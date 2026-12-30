"""The last period against every earlier one (spec section 7)."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from enum import StrEnum

from observatorio.analytics.changes import ChangeUnit, change
from observatorio.analytics.episodes import year_average
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import (
    Observation,
    Series,
    every_period_since_2000,
    shift_months,
)


class ComparisonBasis(StrEnum):
    """What is compared; the caller knows the indicator."""

    # The value of the period.
    POINT = "point"
    # The average of the 12 months, or 4 quarters, that end with the period.
    AVERAGE = "average"


@dataclass(frozen=True)
class Moment:
    """One earlier period; None means "no data". Nothing is rounded."""

    period: date
    value: Decimal | None
    # From then to now, in the unit asked for (rule R4).
    difference: Decimal | None


@dataclass(frozen=True)
class RecordPeriod:
    """The period of the highest or the lowest visible value."""

    period: date
    is_current: bool


@dataclass(frozen=True)
class Moments:
    """The last period and all the earlier ones since 2000, oldest first."""

    current: Observation
    # Of the measure compared, the current value included; None without data.
    minimum: Decimal | None
    maximum: Decimal | None
    # None if no earlier period has data: there is nothing to compare with.
    highest: RecordPeriod | None
    lowest: RecordPeriod | None
    moments: tuple[Moment, ...]


def compare_moments(
    series: Series, basis: ComparisonBasis, unit: ChangeUnit, level_decimals: int
) -> Moments:
    """Compare the last period with every other one since 2000 (rule R5).

    level_decimals are those the screen shows, and they only decide the
    records. UndefinedChangeError if a percent difference has a zero or
    negative base (rule R4).
    """
    periods = [o.period for o in every_period_since_2000(series).observations]
    if not periods:
        raise ValueError("The series has no period since 2000.")
    last = periods.pop()
    if basis is ComparisonBasis.AVERAGE:
        # Before this one, the series does not have a whole year.
        first = shift_months(
            series.observations[0].period, 12 - series.frequency.months
        )
        periods = [p for p in periods if p >= first]

    def measure(period: date) -> Observation:
        average = basis is ComparisonBasis.AVERAGE
        value = year_average(series, period) if average else series.value_at(period)
        return Observation(period, value)

    current, earlier = measure(last), [measure(p) for p in periods]
    values = [o.value for o in (*earlier, current) if o.value is not None]
    return Moments(
        current=current,
        minimum=min(values, default=None),
        maximum=max(values, default=None),
        highest=_record(earlier, current, level_decimals, max),
        lowest=_record(earlier, current, level_decimals, min),
        moments=tuple(
            Moment(o.period, o.value, change(current.value, o.value, unit))
            for o in earlier
        ),
    )


def _record(
    earlier: list[Observation],
    current: Observation,
    decimals: int,
    best_of: Callable[[list[Decimal]], Decimal],
) -> RecordPeriod | None:
    """The record as the screen shows it, so it never contradicts the figures.

    Two values that look the same are a tie. The most recent earlier period
    wins it; the current one is the record only if it beats them all.
    """
    visible = {
        o.period: round_half_away(o.value, decimals)
        for o in earlier
        if o.value is not None
    }
    if not visible:
        return None
    best = best_of(list(visible.values()))
    if current.value is not None:
        now = round_half_away(current.value, decimals)
        if now != best and best_of([now, best]) == now:
            return RecordPeriod(current.period, is_current=True)
    latest = max(period for period, value in visible.items() if value == best)
    return RecordPeriod(latest, is_current=False)
