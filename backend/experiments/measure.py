"""Timing of every version on one series."""

import gc
import math
import statistics
import time
from collections.abc import Callable
from dataclasses import dataclass

from series import MonthlySeries
from yoy import (
    LAG,
    Comparison,
    check_consecutive,
    compare,
    to_frame,
    yoy_iterrows,
    yoy_itertuples,
    yoy_pure,
    yoy_vectorised,
)

REPETITIONS = 5
# Fast calculations run several times per measurement, up to about this time,
# because a single run is too short to be timed reliably.
MINIMUM_SECONDS = 0.2
LONG_RUN_SECONDS = 5.0


@dataclass(frozen=True)
class Timing:
    """Median seconds of one version; conversion is None if it needs none."""

    version: str
    calculation: float
    conversion: float | None


@dataclass(frozen=True)
class SeriesResult:
    rows: int
    timings: list[Timing]
    comparison: Comparison
    pandas_versions_identical: bool


def measure[T](function: Callable[[], T]) -> tuple[float, T]:
    """Median seconds of one call, over REPETITIONS measurements, and its result.

    A first run sets how many calls each measurement needs. It also warms up, so
    it is not counted, unless it is so long that the warm-up makes no difference.
    """
    first, result = _time(function, 1)
    runs = max(1, math.ceil(MINIMUM_SECONDS / first))
    measured = [first] if first >= LONG_RUN_SECONDS else []
    while len(measured) < REPETITIONS:
        measured.append(_time(function, runs)[0] / runs)
    return statistics.median(measured), result


def _time[T](function: Callable[[], T], runs: int) -> tuple[float, T]:
    gc.collect()
    start = time.perf_counter()
    for _ in range(runs):
        result = function()
    return time.perf_counter() - start, result


def measure_series(series: MonthlySeries) -> SeriesResult:
    """Time the versions and check that their results agree."""
    check_consecutive(series.months)
    conversion, frame = measure(lambda: to_frame(series))
    pure_time, pure = measure(lambda: yoy_pure(series.values))
    column_time, column = measure(lambda: yoy_vectorised(frame))
    tuples_time, tuples = measure(lambda: yoy_itertuples(frame))
    rows_time, rows = measure(lambda: yoy_iterrows(frame))
    vectorised = [None] * LAG + column.iloc[LAG:].tolist()
    return SeriesResult(
        rows=len(series.values),
        timings=[
            Timing("Python puro (`Decimal`)", pure_time, None),
            Timing("pandas, columna entera", column_time, conversion),
            Timing("pandas, fila a fila con `itertuples`", tuples_time, conversion),
            Timing("pandas, fila a fila con `iterrows`", rows_time, conversion),
        ],
        comparison=compare(pure, vectorised),
        pandas_versions_identical=vectorised == tuples == rows,
    )
