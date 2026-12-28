"""Changes of a series against an earlier period (rules R3, R4 and R12).

The period compared with is always found by date. If it is missing or empty,
the change is "no data". Nothing is rounded here.
"""

from decimal import Decimal
from enum import Enum

from observatorio.analytics.series import (
    Frequency,
    Observation,
    Series,
    shift_months,
)


class ChangeUnit(Enum):
    """How a change is expressed (rule R4); the caller knows the indicator."""

    # Rates, ratios and survey balances: a subtraction.
    POINTS = "points"
    # Indices and levels.
    PERCENT = "percent"


class UndefinedChangeError(ValueError):
    """A percent change over a zero or negative base (rule R4)."""


def monthly_change(series: Series, unit: ChangeUnit) -> Series:
    """Change of each month against the month before."""
    if series.frequency is not Frequency.MONTHLY:
        raise ValueError("The monthly change needs a monthly series.")
    return _changes(series, unit, months=1)


def quarterly_change(series: Series, unit: ChangeUnit) -> Series:
    """Change of each quarter against the quarter before."""
    if series.frequency is not Frequency.QUARTERLY:
        raise ValueError("The quarterly change needs a quarterly series.")
    return _changes(series, unit, months=3)


def yearly_change(series: Series, unit: ChangeUnit) -> Series:
    """Change of each period against the same period one year before."""
    return _changes(series, unit, months=12)


def change(
    current: Decimal | None, base: Decimal | None, unit: ChangeUnit
) -> Decimal | None:
    """Change from base to current; None if either is missing.

    A percent change over a zero or negative base is not defined:
    UndefinedChangeError.
    """
    if current is None or base is None:
        return None
    if unit is ChangeUnit.POINTS:
        return current - base
    if base <= 0:
        raise UndefinedChangeError(
            f"Percent change: the base must be above zero, not {base}."
        )
    return (current - base) * 100 / base


def _changes(series: Series, unit: ChangeUnit, months: int) -> Series:
    return Series(
        series.frequency,
        tuple(
            Observation(
                o.period,
                change(o.value, series.value_at(shift_months(o.period, -months)), unit),
            )
            for o in series.observations
        ),
    )
