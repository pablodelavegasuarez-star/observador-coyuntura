"""Good or bad, and better or worse than a year before.

Rules: docs/datos/especificacion-cuadro.md, section 13. "Case n" is the row n
of the cases validated by Pablo on 2027-01-01; those that need the API are in
test_situation_endpoint.py. All the data is made up.
"""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive

from observatorio.analytics.series import Frequency, Series
from observatorio.analytics.situation import (
    Better,
    Counts,
    Criterion,
    Position,
    Situation,
    Trend,
    assess,
    complete_quarters,
    count,
    position_change,
    trend,
)

HIGHER = Criterion(Better.HIGHER)
LOWER = Criterion(Better.LOWER)
NEAR_2 = Criterion(Better.CLOSER_TO_TARGET, Decimal(2))
START = date(2000, 1, 1)


def months(values: list[str | None], start: date = START) -> Series:
    return consecutive(Frequency.MONTHLY, start, values)


def last(values: list[str | None], criterion: Criterion = HIGHER) -> Position | None:
    """The position of the last of those months."""
    series = months(values)
    return assess(series, criterion).at(series.observations[-1].period).position


def share(values: list[str | None], criterion: Criterion = HIGHER) -> Decimal:
    found = last(values, criterion)
    assert found is not None
    return found.share


# --- Position, and good or bad ---


def test_case_1_exactly_50_is_good() -> None:
    found = last(["1", "3", "2"])
    assert found is not None
    assert found.share == 50
    assert found.is_good


def test_case_2_just_below_50_is_bad() -> None:
    found = last([*["1"] * 499, *["3"] * 501, "2"])
    assert found is not None
    assert found.share == Decimal("49.9")
    assert not found.is_good


def test_case_6_the_lowest_unemployment_is_100() -> None:
    assert share(["12", "11", "10.5", "10"], LOWER) == 100


def test_case_7_above_and_below_the_target_are_the_same() -> None:
    others: list[str | None] = ["2", "2.5", "4", "-1"]
    assert share([*others, "1"], NEAR_2) == share([*others, "3"], NEAR_2) == 50


def test_case_8_minus_1_is_worse_than_4() -> None:
    assert share(["4", "-1"], NEAR_2) == 0
    assert share(["-1", "4"], NEAR_2) == 100


def test_case_14_ties_are_not_worse() -> None:
    assert share(["1", "2", "2", "3", "2"]) == 25
    # So it is not 100 minus the percentile, which would give 75.
    assert share(["1", "2", "2", "3", "2"], LOWER) == 25
    # At the same distance from the target, one on each side.
    assert share(["1", "3"], NEAR_2) == 0


def test_case_13_a_revision_of_an_old_period_changes_the_others() -> None:
    assert share(["1", "3", "2"]) == 50
    assert share(["1", "1", "2"]) == 100


def test_periods_before_2000_neither_count_nor_have_a_position() -> None:
    series = months(["1", "9", "5"], date(1999, 12, 1))
    assessed = assess(series, HIGHER)
    assert assessed.at(date(2000, 2, 1)).position == Position(worse=0, others=1)
    assert assessed.at(date(1999, 12, 1)) == Situation(date(1999, 12, 1))


def test_empty_periods_are_not_others() -> None:
    assert last(["1", None, "3", "2"]) == Position(worse=1, others=2)


@pytest.mark.parametrize("values", [["5"], [None, "5"]])
def test_alone_it_has_a_value_but_no_position(values: list[str | None]) -> None:
    series = months(values)
    found = assess(series, HIGHER).at(series.observations[-1].period)
    assert found.value == 5
    assert found.position is None


@pytest.mark.parametrize(
    ("worse", "grade"),
    [(0, 1), (99, 1), (100, 2), (299, 2), (300, 3), (499, 3)]
    + [(500, 4), (699, 4), (700, 5), (899, 5), (900, 6), (1000, 6)],
)
def test_grades(worse: int, grade: int) -> None:
    assert Position(worse, 1000).grade == grade


def test_a_target_is_needed_only_to_be_close_to_it() -> None:
    with pytest.raises(ValueError, match="target"):
        Criterion(Better.CLOSER_TO_TARGET)
    with pytest.raises(ValueError, match="target"):
        Criterion(Better.HIGHER, Decimal(2))


# --- Trend ---


@pytest.mark.parametrize(
    ("now", "expected"),
    [
        pytest.param(550, Trend.SAME, id="case-3-up-5"),
        pytest.param(450, Trend.SAME, id="case-3-down-5"),
        pytest.param(551, Trend.BETTER, id="case-4"),
        pytest.param(449, Trend.WORSE, id="case-5"),
        pytest.param(500, Trend.SAME, id="equal"),
    ],
)
def test_trend(now: int, expected: Trend) -> None:
    assert trend(Position(now, 1000), Position(500, 1000)) is expected


@pytest.mark.parametrize("worse", range(9, 180))
def test_exactly_5_is_the_same_even_if_the_shares_do_not_end(worse: int) -> None:
    """9 of 180 is 5, but 100/180 and 91/180 have no last decimal."""
    now, before = Position(worse, 180), Position(worse - 9, 180)
    assert trend(now, before) is Trend.SAME
    assert trend(before, now) is Trend.SAME
    assert position_change(now, before) == 5


def test_the_trend_looks_at_the_same_period_a_year_before() -> None:
    # 2000-01 is the worst; 2001-01, the best.
    series = months(["0", *["5"] * 11, "9"])
    found = assess(series, HIGHER).at(date(2001, 1, 1))
    assert found.year_before == Position(0, 12)
    assert found.change == 100
    assert found.trend is Trend.BETTER


def test_the_quarter_of_a_year_before() -> None:
    series = consecutive(Frequency.QUARTERLY, START, ["9", "5", "5", "5", "0"])
    assert assess(series, HIGHER).at(date(2001, 1, 1)).trend is Trend.WORSE


def test_case_9_without_the_year_before_there_is_no_trend() -> None:
    series = months([None, *["5"] * 11, "9"])
    found = assess(series, HIGHER).at(date(2001, 1, 1))
    assert found.position == Position(11, 11)
    assert found.year_before is None
    assert found.change is None
    assert found.trend is None


def test_case_10_an_empty_period_has_nothing() -> None:
    series = months(["1", *["5"] * 11, None])
    found = assess(series, HIGHER).at(date(2001, 1, 1))
    assert (found.value, found.position, found.change, found.trend) == (None,) * 4
    # What is known of the year before stays.
    assert found.year_before == Position(0, 11)


def test_a_period_that_the_series_does_not_have() -> None:
    period = date(2030, 1, 1)
    assert assess(months(["1", "2"]), HIGHER).at(period) == Situation(period)


# --- Counts ---


def test_the_counts_carry_their_totals() -> None:
    good, bad = Position(9, 10), Position(1, 10)
    counts = count(
        [
            Situation(START, Decimal(1), good, bad),
            Situation(START, Decimal(1), bad, good),
            Situation(START, Decimal(1), good, good),
            Situation(START, Decimal(1), bad, None),
            Situation(START, None, None, good),
        ]
    )
    assert counts == Counts(good=2, bad=2, better=1, worse=1, same=1)
    assert (counts.with_position, counts.with_trend) == (4, 3)


# --- Quarters ---


def quarterly(values: list[str | None]) -> Series:
    return consecutive(Frequency.QUARTERLY, START, values)


def test_case_12_an_unfinished_quarter_is_left_out() -> None:
    # Five months: the second quarter has no last month yet.
    series = [months(["1"] * 5), quarterly(["1", "1"])]
    assert complete_quarters(series) == (START,)
    series[0] = months(["1"] * 6)
    assert complete_quarters(series) == (START, date(2000, 4, 1))


def test_an_empty_last_month_does_not_end_the_quarter() -> None:
    series = [months([*["1"] * 5, None]), quarterly(["1", "1"])]
    assert complete_quarters(series) == (START,)


def test_a_gap_in_the_middle_does_not_cut_the_quarters() -> None:
    assert len(complete_quarters([quarterly(["1", None, "1"])])) == 3


def test_no_complete_quarter() -> None:
    assert complete_quarters([months(["1"])]) == ()
    assert complete_quarters([]) == ()
    # They never have data at the same time.
    assert complete_quarters([quarterly(["1", None]), quarterly([None, "1"])]) == ()
