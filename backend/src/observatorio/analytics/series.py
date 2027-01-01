"""The input of every calculation: one series with its frequency and periods."""

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from enum import StrEnum
from itertools import pairwise

# What we show and rank starts here (rule R5); earlier data only feeds the
# changes of the year 2000.
HISTORY_START = date(2000, 1, 1)


class Frequency(StrEnum):
    """Native frequency of a series, with the codes of the database."""

    MONTHLY = "M"
    QUARTERLY = "Q"

    @property
    def months(self) -> int:
        """Months in one period."""
        return 1 if self is Frequency.MONTHLY else 3


@dataclass(frozen=True)
class Observation:
    """One period, named by its first day. value None means "no data"."""

    period: date
    value: Decimal | None


@dataclass(frozen=True)
class Series:
    """Observations in chronological order, without repeated periods.

    A period may be missing: asking for it gives "no data", the same as a
    period with an empty value.
    """

    frequency: Frequency
    observations: tuple[Observation, ...]
    _values: dict[date, Decimal | None] = field(init=False, repr=False, compare=False)

    def __post_init__(self) -> None:
        for observation in self.observations:
            period = observation.period
            if period.day != 1 or (period.month - 1) % self.frequency.months != 0:
                raise ValueError(
                    f"{period} is not the first day of a period "
                    f"of frequency {self.frequency.value}."
                )
        for previous, current in pairwise(self.observations):
            if current.period == previous.period:
                raise ValueError(f"Period {current.period} is repeated.")
            if current.period < previous.period:
                raise ValueError(
                    f"Series not in order: {current.period} "
                    f"comes after {previous.period}."
                )
        # The dataclass is frozen, so the index is set through object.
        object.__setattr__(
            self, "_values", {o.period: o.value for o in self.observations}
        )

    def value_at(self, period: date) -> Decimal | None:
        """The value of that exact period; None if it is missing or empty."""
        return self._values.get(period)


def shift_months(period: date, months: int) -> date:
    """The first day of the month that many months later (earlier if negative)."""
    total = period.year * 12 + period.month - 1 + months
    return date(total // 12, total % 12 + 1, 1)


def end_of_quarter(quarter: date, frequency: Frequency) -> date:
    """The last month of the quarter, or the quarter itself."""
    return shift_months(quarter, 3 - frequency.months)


def every_period_since_2000(series: Series) -> Series:
    """The series from 2000 (rule R5) to its last period, without gaps.

    A missing period is added as an empty value: nothing is interpolated. A
    series that starts after 2000 keeps its own start: nothing goes before it.
    Empty if the series has no period since 2000.
    """
    if not series.observations or series.observations[-1].period < HISTORY_START:
        return Series(series.frequency, ())
    last = series.observations[-1].period
    periods = [max(HISTORY_START, series.observations[0].period)]
    while periods[-1] < last:
        periods.append(shift_months(periods[-1], series.frequency.months))
    return Series(
        series.frequency,
        tuple(Observation(period, series.value_at(period)) for period in periods),
    )


def between(series: Series, first: date | None, last: date | None) -> Series:
    """Only the periods from first to last, both included; None is no limit."""
    return Series(
        series.frequency,
        tuple(
            o
            for o in series.observations
            if (first is None or o.period >= first)
            and (last is None or o.period <= last)
        ),
    )


def ending_at(series: Series, last: date) -> Series:
    """The series up to that period, which is added empty if it is missing.

    So "the last value" is always the one of that period, never another one.
    """
    kept = between(series, None, last).observations
    if not kept or kept[-1].period != last:
        kept = (*kept, Observation(last, None))
    return Series(series.frequency, kept)
