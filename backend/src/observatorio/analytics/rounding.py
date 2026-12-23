"""Rounding of results before they are shown; calculations stay exact."""

from decimal import ROUND_HALF_UP, Decimal


def round_to_one_decimal(value: Decimal) -> Decimal:
    """Ties go away from zero (12.25 is 12.3, -12.25 is -12.3); no minus zero."""
    rounded = value.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)
    return abs(rounded) if rounded.is_zero() else rounded
