"""Read stored series; nothing here writes to the database."""

from collections.abc import Collection
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import Engine, select, tuple_

from observatorio.storage.models import Observation, Series
from observatorio.storage.repository import ObservationData


@dataclass(frozen=True)
class StoredSeries:
    """A catalogue row with all its observations, in chronological order."""

    source_updated_at: datetime | None
    last_fetched_at: datetime | None
    observations: tuple[ObservationData, ...]


@dataclass(frozen=True)
class CapturedSeries:
    """A stored series and when its last period was captured for the first time."""

    stored: StoredSeries
    # Not changed by a revision of that period; None without observations.
    last_period_captured_at: datetime | None


def read_series(
    engine: Engine, source: str, source_codes: Collection[str]
) -> dict[str, StoredSeries]:
    """The whole stored history of some series of one source, by code."""
    found = read_captured_series(engine, [(source, code) for code in source_codes])
    return {code: series.stored for (_, code), series in found.items()}


def read_captured_series(
    engine: Engine, keys: Collection[tuple[str, str]]
) -> dict[tuple[str, str], CapturedSeries]:
    """The whole stored history of some series, by source and code.

    A series that is not in the catalogue is left out. REPEATABLE READ makes
    both queries see the same snapshot, so an ingestion that commits between
    them cannot mix old and new data.
    """
    with engine.connect().execution_options(
        isolation_level="REPEATABLE READ"
    ) as connection:
        series = connection.execute(
            select(
                Series.id,
                Series.source,
                Series.source_code,
                Series.source_updated_at,
                Series.last_fetched_at,
            ).where(tuple_(Series.source, Series.source_code).in_(keys))
        ).all()
        rows = connection.execute(
            select(
                Observation.series_id,
                Observation.period,
                Observation.value,
                Observation.source_flag,
                Observation.fetched_at,
            )
            .where(Observation.series_id.in_([s.id for s in series]))
            .order_by(Observation.series_id, Observation.period)
        ).all()
    observations: dict[int, list[ObservationData]] = {s.id: [] for s in series}
    captured_at: dict[int, datetime] = {}
    for row in rows:
        observations[row.series_id].append(
            ObservationData(row.period, row.value, row.source_flag)
        )
        # In order of period, so the one that stays is that of the last.
        captured_at[row.series_id] = row.fetched_at
    return {
        (s.source, s.source_code): CapturedSeries(
            StoredSeries(
                s.source_updated_at, s.last_fetched_at, tuple(observations[s.id])
            ),
            captured_at.get(s.id),
        )
        for s in series
    }
