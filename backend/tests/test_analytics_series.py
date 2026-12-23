"""What a valid series is: ordered, without repeated periods."""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import monthly

from observatorio.analytics.series import (
    Frequency,
    Observation,
    Series,
    every_period_since_2000,
    shift_months,
)


def _series(frequency: Frequency, *periods: date) -> Series:
    return Series(frequency, tuple(Observation(p, Decimal(1)) for p in periods))


def test_unordered_series_is_rejected() -> None:
    with pytest.raises(ValueError, match="not in order: 2026-01-01 comes after 2026-0"):
        _series(Frequency.MONTHLY, date(2026, 2, 1), date(2026, 1, 1))


def test_repeated_period_is_rejected() -> None:
    with pytest.raises(ValueError, match="2026-01-01 is repeated"):
        _series(Frequency.MONTHLY, date(2026, 1, 1), date(2026, 1, 1))


@pytest.mark.parametrize(
    ("frequency", "period"),
    [
        (Frequency.MONTHLY, date(2026, 1, 15)),
        (Frequency.QUARTERLY, date(2026, 2, 1)),
        (Frequency.QUARTERLY, date(2026, 1, 2)),
    ],
)
def test_date_that_does_not_start_a_period_is_rejected(
    frequency: Frequency, period: date
) -> None:
    with pytest.raises(ValueError, match="not the first day"):
        _series(frequency, period)


def test_missing_and_empty_periods_have_no_value() -> None:
    series = monthly({"2026-01": "1", "2026-02": None, "2026-04": "4"})
    assert series.value_at(date(2026, 1, 1)) == Decimal(1)
    assert series.value_at(date(2026, 2, 1)) is None
    assert series.value_at(date(2026, 3, 1)) is None


@pytest.mark.parametrize(
    ("months", "expected"),
    [
        (0, date(2026, 1, 1)),
        (-1, date(2025, 12, 1)),
        (-12, date(2025, 1, 1)),
        (11, date(2026, 12, 1)),
        (12, date(2027, 1, 1)),
    ],
)
def test_shift_months_crosses_years(months: int, expected: date) -> None:
    assert shift_months(date(2026, 1, 1), months) == expected


def test_missing_months_are_added_empty_from_2000() -> None:
    series = monthly({"1999-12": "9", "2000-02": "10", "2000-04": None})

    assert every_period_since_2000(series) == monthly(
        {"2000-01": None, "2000-02": "10", "2000-03": None, "2000-04": None}
    )


def test_missing_quarters_are_added_by_quarter() -> None:
    series = _series(Frequency.QUARTERLY, date(2000, 1, 1), date(2000, 7, 1))

    assert [o.period for o in every_period_since_2000(series).observations] == [
        date(2000, 1, 1),
        date(2000, 4, 1),
        date(2000, 7, 1),
    ]


@pytest.mark.parametrize("values", [{}, {"1999-12": "9"}])
def test_nothing_since_2000_gives_an_empty_series(values: dict[str, str]) -> None:
    assert every_period_since_2000(monthly({**values})).observations == ()
