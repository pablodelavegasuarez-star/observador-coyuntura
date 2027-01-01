"""Good or bad against its history, and better or worse than a year before.

Rules: docs/datos/especificacion-cuadro.md, section 13. What is measured and
which way is better come from the caller, who knows the indicator. Limits are
compared with whole counts and not with divisions, whose last digit could turn
an exact 5 into slightly more than 5. Nothing is rounded here.
"""

from bisect import bisect_left
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from enum import StrEnum
from typing import Final

from observatorio.analytics.series import (
    HISTORY_START,
    Series,
    end_of_quarter,
    shift_months,
)

GOOD_FROM: Final = 50
# A move of up to this many points, both ways, is "almost the same".
SAME_UP_TO: Final = 5
# Where the grades 2 to 6 start; grade 1 is below all of them.
GRADES_FROM: Final = (10, 30, 50, 70, 90)


class Better(StrEnum):
    """Which values of a measure are the better ones."""

    HIGHER = "higher"
    LOWER = "lower"
    CLOSER_TO_TARGET = "closer_to_target"


class Trend(StrEnum):
    """The position against the one of the same period a year before."""

    BETTER = "better"
    WORSE = "worse"
    SAME = "same"


@dataclass(frozen=True)
class Criterion:
    """Which way is better; the target only if being close to it is."""

    better: Better
    target: Decimal | None = None

    def __post_init__(self) -> None:
        if (self.target is not None) != (self.better is Better.CLOSER_TO_TARGET):
            raise ValueError("A target goes with, and only with, CLOSER_TO_TARGET.")

    def score(self, value: Decimal) -> Decimal:
        """A number that is higher the better the value is."""
        if self.target is not None:
            return -abs(value - self.target)
        return value if self.better is Better.HIGHER else -value


@dataclass(frozen=True)
class Position:
    """How many of the other periods since 2000 were strictly worse."""

    worse: int
    # Those with data, without the period itself; never zero.
    others: int

    @property
    def share(self) -> Decimal:
        """The position, from 0 to 100."""
        return Decimal(self.worse) * 100 / self.others

    @property
    def is_good(self) -> bool:
        return self._reaches(GOOD_FROM)

    @property
    def grade(self) -> int:
        """From 1, the worst, to 6, the best."""
        return 1 + sum(self._reaches(limit) for limit in GRADES_FROM)

    def _reaches(self, limit: int) -> bool:
        return self.worse * 100 >= limit * self.others


def position_change(now: Position, before: Position) -> Decimal:
    """Points from the position before to the one now."""
    points, scale = _difference(now, before)
    return Decimal(points) / scale


def trend(now: Position, before: Position) -> Trend:
    """Better or worse only if it moves more than 5 points."""
    points, scale = _difference(now, before)
    if abs(points) <= SAME_UP_TO * scale:
        return Trend.SAME
    return Trend.BETTER if points > 0 else Trend.WORSE


def _difference(now: Position, before: Position) -> tuple[int, int]:
    """The difference in points as an exact fraction."""
    return (
        (now.worse * before.others - before.worse * now.others) * 100,
        now.others * before.others,
    )


@dataclass(frozen=True)
class Situation:
    """One indicator in one period; None means "no data"."""

    period: date
    value: Decimal | None = None
    position: Position | None = None
    year_before: Position | None = None

    @property
    def change(self) -> Decimal | None:
        if self.position is None or self.year_before is None:
            return None
        return position_change(self.position, self.year_before)

    @property
    def trend(self) -> Trend | None:
        if self.position is None or self.year_before is None:
            return None
        return trend(self.position, self.year_before)


@dataclass(frozen=True)
class Assessment:
    """The value and the position of every period of a measure since 2000."""

    values: Mapping[date, Decimal]
    positions: Mapping[date, Position]

    def at(self, period: date) -> Situation:
        """That exact period, empty if it has no data; never another one."""
        return Situation(
            period,
            self.values.get(period),
            self.positions.get(period),
            self.positions.get(shift_months(period, -12)),
        )


def assess(series: Series, criterion: Criterion) -> Assessment:
    """Compare every period with all the others since 2000 (rules R5 and R11).

    Past periods are also compared with what came later. A period that is the
    only one with data has a value but no position.
    """
    values = {
        o.period: o.value
        for o in series.observations
        if o.period >= HISTORY_START and o.value is not None
    }
    scores = {period: criterion.score(value) for period, value in values.items()}
    ordered = sorted(scores.values())
    others = len(ordered) - 1
    # The place of the first equal one is the number of strictly worse ones.
    positions = {
        period: Position(bisect_left(ordered, score), others)
        for period, score in scores.items()
        if others > 0
    }
    return Assessment(values, positions)


@dataclass(frozen=True)
class Counts:
    """How many indicators are in each state; those without data do not count."""

    good: int
    bad: int
    better: int
    worse: int
    same: int

    @property
    def with_position(self) -> int:
        return self.good + self.bad

    @property
    def with_trend(self) -> int:
        return self.better + self.worse + self.same


def count(situations: Iterable[Situation]) -> Counts:
    """Count the indicators of one moment."""
    found = list(situations)
    good = [s.position.is_good for s in found if s.position is not None]
    trends = [s.trend for s in found]
    return Counts(
        good=good.count(True),
        bad=good.count(False),
        better=trends.count(Trend.BETTER),
        worse=trends.count(Trend.WORSE),
        same=trends.count(Trend.SAME),
    )


def complete_quarters(measures: Sequence[Series]) -> tuple[date, ...]:
    """Every quarter from 2000 to the last one in which all have data.

    A monthly series has data in a quarter if its last month has it. A quarter
    in the middle stays even if something is missing in it.
    """
    if not measures:
        return ()
    end = max(
        (s.observations[-1].period for s in measures if s.observations),
        default=HISTORY_START,
    )
    quarters = [HISTORY_START]
    while (following := shift_months(quarters[-1], 3)) <= end:
        quarters.append(following)
    while quarters and not all(
        s.value_at(end_of_quarter(quarters[-1], s.frequency)) is not None
        for s in measures
    ):
        quarters.pop()
    return tuple(quarters)
