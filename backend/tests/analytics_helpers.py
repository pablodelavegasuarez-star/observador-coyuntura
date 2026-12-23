"""Short ways to build made-up series in the analytics tests."""

from datetime import date
from decimal import Decimal

from observatorio.analytics.series import (
    Frequency,
    Observation,
    Series,
    shift_months,
)


def monthly(values: dict[str, str | None]) -> Series:
    """A monthly series from {"2025-10": "10.5"}; None is an empty value."""
    return Series(
        Frequency.MONTHLY,
        tuple(
            Observation(
                date.fromisoformat(f"{month}-01"),
                None if value is None else Decimal(value),
            )
            for month, value in values.items()
        ),
    )


def consecutive(frequency: Frequency, start: date, values: list[str | None]) -> Series:
    """A series with no gaps in its periods, from the start date."""
    return Series(
        frequency,
        tuple(
            Observation(
                shift_months(start, i * frequency.months),
                None if value is None else Decimal(value),
            )
            for i, value in enumerate(values)
        ),
    )
