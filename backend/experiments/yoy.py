"""Year-on-year variation in percentage points, written in several ways.

Specification, section 4: value of the month minus the value 12 months before.
The first 12 months have no variation. Every version works by position, so the
months must be consecutive: call check_consecutive first.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal
from itertools import pairwise
from typing import Any

import pandas as pd
from series import MonthlySeries

LAG = 12


def check_consecutive(months: Sequence[int]) -> None:
    """Reject a series with a missing, repeated or unordered month."""
    for previous, current in pairwise(months):
        if current != previous + 1:
            raise ValueError(f"Months are not consecutive: {previous}, {current}.")


def yoy_pure(values: Sequence[Decimal]) -> list[Decimal | None]:
    """Pure Python with exact decimal arithmetic."""
    return [
        None if position < LAG else value - values[position - LAG]
        for position, value in enumerate(values)
    ]


def to_frame(series: MonthlySeries) -> pd.DataFrame:
    """The series as a DataFrame, with the Decimal values converted to float64."""
    return pd.DataFrame(
        {"month": series.months, "value": [float(value) for value in series.values]}
    )


def yoy_vectorised(frame: pd.DataFrame) -> "pd.Series[float]":
    """pandas on the whole column. The first 12 results are NaN."""
    column: pd.Series[float] = frame["value"]
    return column - column.shift(LAG)


def yoy_iterrows(frame: pd.DataFrame) -> list[float | None]:
    """pandas row by row with iterrows, which builds a Series for each row."""
    seen: list[float] = []
    result: list[float | None] = []
    for position, (_, row) in enumerate(frame.iterrows()):
        value = row["value"]
        result.append(None if position < LAG else value - seen[position - LAG])
        seen.append(value)
    return result


def yoy_itertuples(frame: pd.DataFrame) -> list[float | None]:
    """pandas row by row with itertuples, which builds a named tuple for each row."""
    seen: list[float] = []
    result: list[float | None] = []
    # pandas-stubs cannot know the type of each field. An annotation has no cost at
    # run time; a cast would add a call per row to what is being timed.
    row: Any
    for position, row in enumerate(frame.itertuples(index=False)):
        value: float = row.value
        result.append(None if position < LAG else value - seen[position - LAG])
        seen.append(value)
    return result


@dataclass(frozen=True)
class Comparison:
    """How far the float results are from the exact ones."""

    compared: int
    equal_unrounded: int
    equal_rounded: int
    largest_difference: Decimal


def compare(
    exact: Sequence[Decimal | None], floats: Sequence[float | None]
) -> Comparison:
    """Compare float results with Decimal results.

    Unrounded: the float is the one closest to the exact decimal result.
    Rounded: the float rounded to one decimal, the precision of the source,
    reads the same as the exact result.
    """
    compared = equal_unrounded = equal_rounded = 0
    largest = Decimal(0)
    for expected, actual in zip(exact, floats, strict=True):
        if expected is None and actual is None:
            continue
        if expected is None or actual is None:
            raise ValueError("The two results are not empty in the same months.")
        compared += 1
        equal_unrounded += float(expected) == actual
        equal_rounded += expected == Decimal(str(round(float(actual), 1)))
        largest = max(largest, abs(Decimal(actual) - expected))
    return Comparison(compared, equal_unrounded, equal_rounded, largest)
