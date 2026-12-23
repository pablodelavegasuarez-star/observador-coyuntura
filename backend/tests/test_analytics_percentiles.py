"""Historical percentile (rule R11) since 2000 (rules R5 and R6)."""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive, monthly

from observatorio.analytics.changes import ChangeUnit, monthly_change, yearly_change
from observatorio.analytics.percentiles import percentile
from observatorio.analytics.series import Frequency


@pytest.mark.parametrize(
    ("values", "expected"),
    [
        # Cases 3, 4 and 5 approved by Pablo; the current value is the last.
        pytest.param(["10.5", "10.3", "10.8", "10.3", "10.4"], "50", id="case-3"),
        pytest.param(["10.5", "10.3", "10.8", "10.3", "10.3"], "0", id="case-4"),
        pytest.param(["10.3"], None, id="case-5"),
        pytest.param(["8", "10", "12", "15", None, "12"], "50", id="spec-example"),
        pytest.param(["1", "2", "3"], "100", id="maximum"),
        pytest.param([None, "3"], None, id="no-other-with-data"),
        pytest.param(["1", "2", None], None, id="last-period-empty"),
        pytest.param([], None, id="empty-series"),
    ],
)
def test_percentile(values: list[str | None], expected: str | None) -> None:
    series = consecutive(Frequency.MONTHLY, date(2026, 1, 1), values)
    assert percentile(series) == (None if expected is None else Decimal(expected))


def test_percentile_is_not_rounded() -> None:
    series = consecutive(Frequency.MONTHLY, date(2026, 1, 1), ["1", "3", "4", "2"])
    assert percentile(series) == Decimal(100) / Decimal(3)


def test_periods_before_2000_do_not_count() -> None:
    series = monthly({"1999-12": "1", "2000-01": "9", "2000-02": "5"})
    assert percentile(series) == Decimal(0)


def test_changes_of_2000_use_the_data_of_1999() -> None:
    # Change of 2000-01 = 2, only known thanks to 1999-12; the current one is 3.
    level = monthly({"1999-12": "10", "2000-01": "12", "2000-02": "15"})
    assert percentile(monthly_change(level, ChangeUnit.POINTS)) == Decimal(100)


def test_changes_of_1999_do_not_count() -> None:
    # Yearly changes: 1999-01 = 1, 2000-01 = 9, 2001-01 = 5.
    level = monthly({"1998-01": "0", "1999-01": "1", "2000-01": "10", "2001-01": "15"})
    assert percentile(yearly_change(level, ChangeUnit.POINTS)) == Decimal(0)
