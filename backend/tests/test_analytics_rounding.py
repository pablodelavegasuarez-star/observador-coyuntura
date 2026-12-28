"""Ties go away from zero, zero has no sign, and 0, 1 or 2 decimals."""

from decimal import Decimal

import pytest

from observatorio.analytics.rounding import round_half_away


@pytest.mark.parametrize(
    ("exact", "decimals", "expected"),
    [
        ("12.25", 1, "12.3"),
        ("-12.25", 1, "-12.3"),
        ("12.35", 1, "12.4"),
        ("12.249", 1, "12.2"),
        ("0.05", 1, "0.1"),
        ("-0.05", 1, "-0.1"),
        ("-0.04", 1, "0.0"),
        ("0", 1, "0.0"),
        ("10", 1, "10.0"),
        ("49876.5", 0, "49877"),
        ("-2.5", 0, "-3"),
        ("2.499", 0, "2"),
        ("-0.4", 0, "0"),
        ("3.275", 2, "3.28"),
        ("-3.275", 2, "-3.28"),
        ("3.2749", 2, "3.27"),
        ("-0.004", 2, "0.00"),
    ],
)
def test_round_half_away(exact: str, decimals: int, expected: str) -> None:
    # Compared as text: Decimal("-0.0") == Decimal("0.0") would hide the sign.
    assert str(round_half_away(Decimal(exact), decimals)) == expected
