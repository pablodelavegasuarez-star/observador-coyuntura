"""Monthly, quarterly and yearly changes (rules R3, R4 and R12)."""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive, monthly

from observatorio.analytics.changes import (
    ChangeUnit,
    UndefinedChangeError,
    monthly_change,
    quarterly_change,
    yearly_change,
)
from observatorio.analytics.series import Frequency

OCT_2026 = date(2026, 10, 1)


def test_yearly_change_in_points() -> None:
    # Case 1 approved by Pablo.
    series = monthly({"2025-10": "10.5", "2026-10": "10.3"})
    changes = yearly_change(series, ChangeUnit.POINTS)
    assert changes.value_at(OCT_2026) == Decimal("-0.2")


def test_yearly_change_without_the_month_a_year_before_is_no_data() -> None:
    # Case 2 approved by Pablo. The nearest months are there and are not used.
    series = monthly({"2025-09": "10.6", "2025-11": "10.4", "2026-10": "10.3"})
    changes = yearly_change(series, ChangeUnit.POINTS)
    assert changes.observations[-1].period == OCT_2026
    assert changes.value_at(OCT_2026) is None


def test_monthly_change_goes_by_date_not_by_position() -> None:
    series = monthly({"2026-01": "10", "2026-02": "11", "2026-04": "15"})
    changes = monthly_change(series, ChangeUnit.POINTS)
    assert [o.value for o in changes.observations] == [None, Decimal(1), None]


def test_empty_value_on_either_side_is_no_data() -> None:
    series = monthly({"2026-01": "10", "2026-02": None, "2026-03": "12"})
    changes = monthly_change(series, ChangeUnit.POINTS)
    assert [o.value for o in changes.observations] == [None, None, None]


def test_quarterly_series_compares_with_one_and_four_quarters_before() -> None:
    series = consecutive(
        Frequency.QUARTERLY, date(2025, 1, 1), ["100", "101", "102", "120", "150"]
    )
    last = date(2026, 1, 1)
    assert quarterly_change(series, ChangeUnit.PERCENT).value_at(last) == Decimal(25)
    assert yearly_change(series, ChangeUnit.PERCENT).value_at(last) == Decimal(50)


def test_percent_change_is_not_rounded() -> None:
    series = monthly({"2026-01": "3", "2026-02": "4"})
    change = monthly_change(series, ChangeUnit.PERCENT).value_at(date(2026, 2, 1))
    assert change == Decimal(100) / Decimal(3)


@pytest.mark.parametrize("base", ["0", "-5"])
def test_percent_change_over_a_base_not_above_zero_is_rejected(base: str) -> None:
    series = monthly({"2026-01": base, "2026-02": "4"})
    with pytest.raises(UndefinedChangeError, match="base must be above zero"):
        monthly_change(series, ChangeUnit.PERCENT)
    # In points, survey balances cross zero all the time.
    points = monthly_change(series, ChangeUnit.POINTS)
    assert points.value_at(date(2026, 2, 1)) == Decimal(4) - Decimal(base)


def test_change_that_does_not_match_the_frequency_is_rejected() -> None:
    quarterly = consecutive(Frequency.QUARTERLY, date(2026, 1, 1), ["1", "2"])
    with pytest.raises(ValueError, match="needs a monthly series"):
        monthly_change(quarterly, ChangeUnit.POINTS)
    with pytest.raises(ValueError, match="needs a quarterly series"):
        quarterly_change(monthly({"2026-01": "1"}), ChangeUnit.POINTS)
