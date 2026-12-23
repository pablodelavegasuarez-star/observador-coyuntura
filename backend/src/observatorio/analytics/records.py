"""Record rise and record fall of a series of changes (spec section 4)."""

from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from observatorio.analytics.series import HISTORY_START, Series


@dataclass(frozen=True)
class Record:
    """The record change and every period that shares it, oldest first."""

    value: Decimal
    periods: tuple[date, ...]


def largest_rise(changes: Series) -> Record | None:
    """The largest change above zero since 2000; None if there was no rise."""
    rises = [value for value in _since_2000(changes).values() if value > 0]
    return _record(changes, max(rises)) if rises else None


def largest_fall(changes: Series) -> Record | None:
    """The lowest change below zero since 2000; None if there was no fall."""
    falls = [value for value in _since_2000(changes).values() if value < 0]
    return _record(changes, min(falls)) if falls else None


def _since_2000(changes: Series) -> dict[date, Decimal]:
    return {
        o.period: o.value
        for o in changes.observations
        if o.period >= HISTORY_START and o.value is not None
    }


def _record(changes: Series, record: Decimal) -> Record:
    periods = tuple(p for p, v in _since_2000(changes).items() if v == record)
    return Record(record, periods)
