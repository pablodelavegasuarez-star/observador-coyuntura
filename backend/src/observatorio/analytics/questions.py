"""What the questions of the front page answer about the last year.

Rules: docs/diseno/especificacion-pantallas.md, section 4.7. They say whether
a figure went up or down, never whether that is good or bad. The sentences are
written elsewhere (P12).
"""

from decimal import Decimal
from enum import Enum

from observatorio.analytics.changes import ChangeUnit, change
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import Series, shift_months
from observatorio.analytics.situation import Better, Criterion, Trend, assess

# Higher is not better here: the position only counts how many were lower.
_BY_SIZE = Criterion(Better.HIGHER)


class Answer(Enum):
    """The answer to one question."""

    YES = "yes"
    NO = "no"
    # Of a change: it is shown as zero.
    NO_CHANGE = "no_change"
    # Of a level: the change is shown as zero, or the position hardly moves.
    SAME = "same"
    ALMOST_SAME = "almost_same"
    NO_DATA = "no_data"


def is_growing(yearly_change: Decimal | None, decimals: int) -> Answer:
    """Whether a yearly change is above zero, as the screen shows it."""
    if yearly_change is None:
        return Answer.NO_DATA
    shown = round_half_away(yearly_change, decimals)
    if shown == 0:
        return Answer.NO_CHANGE
    return Answer.YES if shown > 0 else Answer.NO


def is_higher(series: Series, unit: ChangeUnit, decimals: int) -> Answer:
    """Whether the last value is higher than that of a year before.

    What is shown goes first: a change that looks like zero is "the same" even
    if the position moves. UndefinedChangeError if a percent change has a zero
    or negative base (rule R4).
    """
    last = series.observations[-1]
    before = series.value_at(shift_months(last.period, -12))
    moved = change(last.value, before, unit)
    # No trend either if the year before is earlier than 2000 (rule R5).
    trend = assess(series, _BY_SIZE).at(last.period).trend
    if moved is None or trend is None:
        return Answer.NO_DATA
    if round_half_away(moved, decimals) == 0:
        return Answer.SAME
    if trend is Trend.SAME:
        return Answer.ALMOST_SAME
    return Answer.YES if moved > 0 else Answer.NO
