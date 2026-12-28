"""Minimum and maximum of the history since 2000 (rule R5)."""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive, monthly

from observatorio.analytics.extremes import Extremes, extremes
from observatorio.analytics.series import Frequency


@pytest.mark.parametrize("frequency", list(Frequency))
@pytest.mark.parametrize(
    ("values", "expected"),
    [
        pytest.param(["3", "1", "4", "2"], ("1", "4"), id="in-the-middle"),
        pytest.param(["-5", "0", "-7.5"], ("-7.5", "0"), id="negative"),
        pytest.param(["2", None, "3", None], ("2", "3"), id="empty-periods"),
        pytest.param([None, "3", None], ("3", "3"), id="only-one-value"),
        pytest.param(["2", "1", "2", "1"], ("1", "2"), id="repeated"),
        pytest.param([None, None], None, id="no-value"),
        pytest.param([], None, id="empty-series"),
    ],
)
def test_extremes(
    frequency: Frequency, values: list[str | None], expected: tuple[str, str] | None
) -> None:
    series = consecutive(frequency, date(2026, 1, 1), values)

    assert extremes(series) == (
        None if expected is None else Extremes(*map(Decimal, expected))
    )


def test_extremes_are_not_rounded() -> None:
    series = monthly({"2000-01": "1.249", "2000-02": "1.251"})

    assert extremes(series) == Extremes(Decimal("1.249"), Decimal("1.251"))


def test_periods_before_2000_do_not_count() -> None:
    series = monthly({"1999-11": "1", "1999-12": "99", "2000-01": "5", "2000-02": "6"})

    assert extremes(series) == Extremes(Decimal(5), Decimal(6))


def test_only_periods_before_2000_is_no_data() -> None:
    assert extremes(monthly({"1999-12": "1"})) is None
