"""Minimum and maximum of a series over its history (rule R5)."""

from dataclasses import dataclass
from decimal import Decimal

from observatorio.analytics.series import HISTORY_START, Series


@dataclass(frozen=True)
class Extremes:
    """The lowest and the highest value; the same if there is only one."""

    minimum: Decimal
    maximum: Decimal


def extremes(series: Series) -> Extremes | None:
    """Since 2000, without the empty periods; None if no period has data."""
    values = [
        o.value
        for o in series.observations
        if o.period >= HISTORY_START and o.value is not None
    ]
    return Extremes(min(values), max(values)) if values else None
