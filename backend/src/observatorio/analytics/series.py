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
