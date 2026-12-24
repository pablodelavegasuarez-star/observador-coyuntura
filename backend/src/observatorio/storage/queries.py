"""Read stored series; nothing here writes to the database."""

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


def read_series(engine: Engine, source: str, source_code: str) -> StoredSeries | None:
    """The whole stored history of a series; None if it is not in the catalogue.

    REPEATABLE READ makes both queries see the same snapshot, so an ingestion
    that commits between them cannot mix old and new data.
    """
    with engine.connect().execution_options(
        isolation_level="REPEATABLE READ"
    ) as connection:
        series = connection.execute(
            select(Series.id, Series.source_updated_at, Series.last_fetched_at).where(
                Series.source == source, Series.source_code == source_code
            )
        ).one_or_none()
        if series is None:
            return None
        rows = connection.execute(
            select(Observation.period, Observation.value, Observation.source_flag)
            .where(Observation.series_id == series.id)
            .order_by(Observation.period)
        ).all()
    return StoredSeries(
        series.source_updated_at,
        series.last_fetched_at,
        tuple(ObservationData(row.period, row.value, row.source_flag) for row in rows),
    )
