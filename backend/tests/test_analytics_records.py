"""Largest rise and largest fall since 2000 (spec section 4)."""

from datetime import date
from decimal import Decimal

from analytics_helpers import monthly

from observatorio.analytics.records import Record, largest_fall, largest_rise


def test_largest_rise_and_largest_fall() -> None:
    changes = monthly({"2026-01": "0.3", "2026-02": "-0.4", "2026-03": "0.1"})
    assert largest_rise(changes) == Record(Decimal("0.3"), (date(2026, 1, 1),))
    assert largest_fall(changes) == Record(Decimal("-0.4"), (date(2026, 2, 1),))


def test_ties_return_every_period() -> None:
    changes = monthly(
        {"2026-01": "0.3", "2026-02": "-0.2", "2026-03": "0.30", "2026-04": "-0.2"}
    )
    rise, fall = largest_rise(changes), largest_fall(changes)
    assert rise is not None and fall is not None
    assert rise.periods == (date(2026, 1, 1), date(2026, 3, 1))
    assert fall.periods == (date(2026, 2, 1), date(2026, 4, 1))


def test_zero_or_the_opposite_sign_is_not_a_record() -> None:
    assert largest_rise(monthly({"2026-01": "0", "2026-02": "-0.1"})) is None
    assert largest_fall(monthly({"2026-01": "0", "2026-02": "0.1"})) is None


def test_no_data_is_no_record() -> None:
    assert largest_rise(monthly({"2026-01": None})) is None
    assert largest_fall(monthly({})) is None


def test_periods_before_2000_and_empty_ones_do_not_count() -> None:
    changes = monthly(
        {"1999-12": "9", "2000-01": "1", "2000-02": None, "2000-03": "-1"}
    )
    assert largest_rise(changes) == Record(Decimal(1), (date(2000, 1, 1),))
