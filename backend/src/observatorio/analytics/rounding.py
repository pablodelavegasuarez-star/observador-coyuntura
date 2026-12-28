"""Rounding of results before they are shown; calculations stay exact."""

from decimal import ROUND_HALF_UP, Decimal


def round_half_away(value: Decimal, decimals: int) -> Decimal:
    """Ties go away from zero (12.25 is 12.3, -12.25 is -12.3); no minus zero."""
    rounded = value.quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP)
    return abs(rounded) if rounded.is_zero() else rounded
