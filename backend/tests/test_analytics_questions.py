"""The answers to the questions of the front page.

Rules: docs/diseno/especificacion-pantallas.md, section 4.7. "Case n" is the
row n of the cases validated by Pablo on 2027-01-01; those that need the API
are in test_front_page_endpoint.py. All the data is made up.
"""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive

from observatorio.analytics.changes import ChangeUnit, UndefinedChangeError
from observatorio.analytics.questions import Answer, is_growing, is_higher
from observatorio.analytics.series import Frequency, Series

POINTS, PERCENT = ChangeUnit.POINTS, ChangeUnit.PERCENT
Q = Frequency.QUARTERLY
START = date(2000, 1, 1)


def with_others(before: str | None, now: str | None, others: list[str]) -> Series:
    """The others, and then a year that starts with before and ends with now.

    The three quarters in the middle are empty, so they do not count.
    """
    return consecutive(Q, START, [*others, before, None, None, None, now])


def moved(between: int, total: int, *, up: bool = True) -> Series:
    """A move over that many of the other values, of a total of others.

    The position changes by (between + 1) / (total + 1): the one that ends
    lower is also below the other one.
    """
    others = ["5"] * between + ["100"] * (total - between)
    return with_others("1", "9", others) if up else with_others("9", "1", others)


# --- Is it growing? ---


@pytest.mark.parametrize(
    ("change", "expected"),
    [
        pytest.param("0.04", Answer.NO_CHANGE, id="case 1"),
        pytest.param("-0.04", Answer.NO_CHANGE, id="case 1, below zero"),
        pytest.param("0", Answer.NO_CHANGE, id="zero"),
        pytest.param("0.05", Answer.YES, id="looks like 0.1"),
        pytest.param("0.1", Answer.YES, id="case 2, up"),
        pytest.param("-0.1", Answer.NO, id="case 2, down"),
        pytest.param(None, Answer.NO_DATA, id="no data"),
    ],
)
def test_growth_is_decided_by_what_is_shown(
    change: str | None, expected: Answer
) -> None:
    value = None if change is None else Decimal(change)
    assert is_growing(value, decimals=1) is expected


# --- Is it higher than a year before? ---


def test_case_3_the_same_as_a_year_before() -> None:
    series = with_others("-1.1", "-1.1", ["-5", "3", "8"])
    assert is_higher(series, POINTS, decimals=1) is Answer.SAME


@pytest.mark.parametrize("up", [True, False], ids=["up", "down"])
def test_case_4_exactly_5_points_is_almost_the_same(up: bool) -> None:
    # 1 of the 20 other values.
    series = moved(0, 19, up=up)
    assert is_higher(series, POINTS, decimals=1) is Answer.ALMOST_SAME


@pytest.mark.parametrize(
    ("up", "expected"), [(True, Answer.YES), (False, Answer.NO)], ids=["up", "down"]
)
def test_case_5_slightly_more_than_5_points(up: bool, expected: Answer) -> None:
    # 5 of 98 is 5.10.
    series = moved(4, 97, up=up)
    assert is_higher(series, POINTS, decimals=1) is expected


def test_case_6_what_is_shown_goes_before_the_position() -> None:
    # A move of 50 points that looks like 0.0.
    series = with_others("10.00", "10.04", ["10.02", "20", "30"])
    assert is_higher(series, POINTS, decimals=1) is Answer.SAME
    # With one more decimal it can be seen.
    assert is_higher(series, POINTS, decimals=2) is Answer.YES


@pytest.mark.parametrize(
    ("before", "now"),
    [
        pytest.param(None, "9", id="case 7"),
        pytest.param("1", None, id="case 8"),
        pytest.param(None, None, id="both"),
    ],
)
def test_cases_7_and_8_without_one_of_the_two(
    before: str | None, now: str | None
) -> None:
    series = with_others(before, now, ["2", "3"])
    assert is_higher(series, POINTS, decimals=1) is Answer.NO_DATA


def test_case_7_the_year_before_is_not_in_the_series() -> None:
    series = consecutive(Q, START, ["1", "2", "3", "4"])
    assert is_higher(series, POINTS, decimals=1) is Answer.NO_DATA


def test_in_2000_there_is_no_position_a_year_before() -> None:
    series = consecutive(Q, date(1999, 1, 1), ["1", "2", "3", "4", "9", "8"])
    assert is_higher(series, POINTS, decimals=1) is Answer.NO_DATA


def test_negative_inflation_that_gets_closer_to_zero_is_more_inflation() -> None:
    """From -1.1 to -0.1: asked by Pablo on 2027-01-01."""
    series = with_others("-1.1", "-0.1", ["-0.5", "2", "3"])
    assert is_higher(series, POINTS, decimals=1) is Answer.YES


def test_a_percent_change_is_rounded_as_a_percent() -> None:
    # 20 more of 50000 is 0.04 %.
    others = ["50010", "60000"]
    assert (
        is_higher(with_others("50000", "50020", others), PERCENT, decimals=1)
        is Answer.SAME
    )
    with pytest.raises(UndefinedChangeError):
        is_higher(with_others("0", "5", others), PERCENT, decimals=1)
