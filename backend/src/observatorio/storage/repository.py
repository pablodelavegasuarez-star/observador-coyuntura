"""Write series and observations to the database, idempotently (ADR-014).

The caller owns the transaction: one transaction per series, so a series is
stored whole or not at all.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from observatorio.storage.models import Observation, Series


@dataclass(frozen=True)
class ObservationData:
    """One period as the source publishes it."""

    period: date
    value: Decimal | None
    flag: str | None


@dataclass
class SyncResult:
    """What a synchronisation changed."""

    inserted: int = 0
    revised: int = 0
    unchanged: int = 0
    deleted_periods: list[date] = field(default_factory=list)


def get_or_create_series(
    session: Session, source: str, source_code: str, frequency: str
) -> Series:
    """The catalogue row of a series, created if it does not exist yet.

    A series never changes its frequency: a mismatch means the catalogue is
    wrong and raises ValueError instead of rewriting the row.
    """
    series = session.scalars(
        select(Series).where(Series.source == source, Series.source_code == source_code)
    ).one_or_none()
    if series is None:
        series = Series(source=source, source_code=source_code, frequency=frequency)
        session.add(series)
        session.flush()
    elif series.frequency != frequency:
        raise ValueError(
            f"Series {source}/{source_code} is stored with frequency "
            f"{series.frequency!r}, the catalogue says {frequency!r}."
        )
    return series


def sync_observations(
    session: Session,
    series: Series,
    incoming: Sequence[ObservationData],
    fetched_at: datetime,
) -> SyncResult:
    """Make the stored observations of a series equal to a validated response.

    - New period: inserted with fetched_at (first capture).
    - Value or flag changed: overwritten, revised_at = fetched_at (rule R7);
      fetched_at keeps the first capture.
    - Nothing changed: the row is not touched.
    - Stored period missing from the response: deleted (rule R9). Only call
      this with a response that passed the whole validation.
    Running it twice with the same data changes nothing the second time.
    """
    periods = [item.period for item in incoming]
    if len(set(periods)) != len(periods):
        raise ValueError("Incoming observations repeat a period.")

    stored = {
        observation.period: observation
        for observation in session.scalars(
            select(Observation).where(Observation.series_id == series.id)
        )
    }
    result = SyncResult()
    for item in incoming:
        current = stored.pop(item.period, None)
        if current is None:
            session.add(
                Observation(
                    series_id=series.id,
                    period=item.period,
                    value=item.value,
                    source_flag=item.flag,
                    fetched_at=fetched_at,
                )
            )
            result.inserted += 1
        elif current.value != item.value or current.source_flag != item.flag:
            current.value = item.value
            current.source_flag = item.flag
            current.revised_at = fetched_at
            result.revised += 1
        else:
            result.unchanged += 1

    for period in sorted(stored):
        session.delete(stored[period])
        result.deleted_periods.append(period)
    session.flush()
    return result
