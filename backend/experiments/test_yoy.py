"""Tests of the experiment. They need the experiments group, not a database.

CI does not run them: see README.md for the command.
"""

from decimal import Decimal

import pytest
from series import MonthlySeries, month_number, synthetic_series, unemployment_series
from yoy import (
    LAG,
    check_consecutive,
    compare,
    to_frame,
    yoy_iterrows,
    yoy_itertuples,
    yoy_pure,
    yoy_vectorised,
)

# Fictitious rates: 14 consecutive months.
TENTHS = [104, 102, 101, 102, 102, 103, 103, 102, 102, 102, 102, 102, 103, 105]
VALUES = [Decimal(tenths) / 10 for tenths in TENTHS]
START = month_number(2025, 1)
SMALL = MonthlySeries(months=[START + i for i in range(len(VALUES))], values=VALUES)


def test_pure_matches_hand_calculation() -> None:
    # 10.3 - 10.4 and 10.5 - 10.2, in percentage points.
    assert yoy_pure(SMALL.values) == [None] * LAG + [Decimal("-0.1"), Decimal("0.3")]


def test_pandas_versions_match_hand_calculation() -> None:
    frame = to_frame(SMALL)
    expected = [None] * LAG + [pytest.approx(-0.1), pytest.approx(0.3)]
    assert yoy_iterrows(frame) == expected
    assert yoy_itertuples(frame) == expected
    vectorised = yoy_vectorised(frame)
    assert vectorised.iloc[:LAG].isna().all()
    assert vectorised.iloc[LAG:].tolist() == expected[LAG:]


def test_series_shorter_than_the_lag_has_no_variation() -> None:
    short = MonthlySeries(months=SMALL.months[:5], values=SMALL.values[:5])
    frame = to_frame(short)
    assert yoy_pure(short.values) == [None] * 5
    assert yoy_iterrows(frame) == yoy_itertuples(frame) == [None] * 5
    assert yoy_vectorised(frame).isna().all()


def test_missing_month_is_rejected() -> None:
    with pytest.raises(ValueError, match="consecutive"):
        check_consecutive([START, START + 1, START + 3])


def test_real_series_is_complete_and_consecutive() -> None:
    series = unemployment_series()
    check_consecutive(series.months)
    assert len(series.values) == 487
    assert series.months[0] == month_number(1986, 4)
    assert series.months[-1] == month_number(2026, 10)


def test_synthetic_series_is_repeatable() -> None:
    first = synthetic_series(1_000)
    assert first == synthetic_series(1_000)
    assert len(first.values) == 1_000
    check_consecutive(first.months)


@pytest.mark.parametrize("series", [unemployment_series(), synthetic_series(5_000)])
def test_versions_agree_after_rounding(series: MonthlySeries) -> None:
    exact = yoy_pure(series.values)
    frame = to_frame(series)
    vectorised = [None] * LAG + yoy_vectorised(frame).iloc[LAG:].tolist()
    assert vectorised == yoy_iterrows(frame) == yoy_itertuples(frame)
    result = compare(exact, vectorised)
    assert result.compared == len(series.values) - LAG
    assert result.equal_rounded == result.compared
    assert result.equal_unrounded < result.compared
    assert result.largest_difference < Decimal("1e-13")


def test_compare_rejects_results_with_different_gaps() -> None:
    with pytest.raises(ValueError, match="empty"):
        compare([None, Decimal("0.1")], [None, None])
