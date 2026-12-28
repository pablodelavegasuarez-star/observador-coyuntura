"""Read stored series; nothing here writes to the database."""

from collections.abc import Collection
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import Engine, select

from observatorio.storage.models import Observation, Series
from observatorio.storage.repository import ObservationData


@dataclass(frozen=True)
class StoredSeries:
    """A catalogue row with all its observations, in chronological order."""

    source_updated_at: datetime | None
    last_fetched_at: datetime | None
    observations: tuple[ObservationData, ...]


def read_series(
    engine: Engine, source: str, source_codes: Collection[str]
) -> dict[str, StoredSeries]:
    """The whole stored history of some series of one source, by code.

    A code that is not in the catalogue is left out. REPEATABLE READ makes
    both queries see the same snapshot, so an ingestion that commits between
    them cannot mix old and new data.
    """
    with engine.connect().execution_options(
        isolation_level="REPEATABLE READ"
    ) as connection:
        series = connection.execute(
            select(
                Series.id,
                Series.source_code,
                Series.source_updated_at,
                Series.last_fetched_at,
            ).where(Series.source == source, Series.source_code.in_(source_codes))
        ).all()
        rows = connection.execute(
            select(
                Observation.series_id,
                Observation.period,
                Observation.value,
                Observation.source_flag,
            )
            .where(Observation.series_id.in_([s.id for s in series]))
            .order_by(Observation.series_id, Observation.period)
        ).all()
    observations: dict[int, list[ObservationData]] = {s.id: [] for s in series}
    for row in rows:
        observations[row.series_id].append(
            ObservationData(row.period, row.value, row.source_flag)
        )
    return {
        s.source_code: StoredSeries(
            s.source_updated_at, s.last_fetched_at, tuple(observations[s.id])
        )
        for s in series
    }
