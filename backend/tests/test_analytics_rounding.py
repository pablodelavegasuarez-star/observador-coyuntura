"""One decimal, with ties away from zero and zero without a sign."""

from decimal import Decimal

import pytest

from observatorio.analytics.rounding import round_to_one_decimal


@pytest.mark.parametrize(
    ("exact", "expected"),
    [
        ("12.25", "12.3"),
        ("-12.25", "-12.3"),
        ("12.35", "12.4"),
        ("12.249", "12.2"),
        ("0.05", "0.1"),
        ("-0.05", "-0.1"),
        ("-0.04", "0.0"),
        ("0", "0.0"),
        ("10", "10.0"),
    ],
)
def test_round_to_one_decimal(exact: str, expected: str) -> None:
    # Compared as text: Decimal("-0.0") == Decimal("0.0") would hide the sign.
    assert str(round_to_one_decimal(Decimal(exact))) == expected
