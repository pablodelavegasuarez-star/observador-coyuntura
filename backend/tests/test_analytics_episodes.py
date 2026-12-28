"""Crisis episodes (spec section 6) and comparisons with before (section 7)."""

from collections.abc import Callable
from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive

from observatorio.analytics.changes import ChangeUnit
from observatorio.analytics.episodes import (
    EPISODES,
    Comparison,
    Episode,
    compare_averages,
    compare_points,
)
from observatorio.analytics.series import Frequency, Observation, Series

M, Q = Frequency.MONTHLY, Frequency.QUARTERLY
CRISIS_2008, CRISIS_2011, CRISIS_2020 = EPISODES
START = date(2007, 7, 1)  # First month of the 2008 reference.


def _drop(series: Series, period: date) -> Series:
    kept = tuple(o for o in series.observations if o.period != period)
    return Series(series.frequency, kept)


def _empty(series: Series, period: date) -> Series:
    return Series(
        series.frequency,
        tuple(
            Observation(o.period, None if o.period == period else o.value)
            for o in series.observations
        ),
    )


# --- Section 6 ----------------------------------------------------------------


@pytest.mark.parametrize(
    ("episode", "label", "months", "quarters"),
    [
        (CRISIS_2008, "2008", ("2008-07", "2009-12", 18), ("2008-07", "2009-10", 6)),
        (
            CRISIS_2011,
            "2011-2013",
            ("2011-01", "2013-06", 30),
            ("2011-01", "2013-04", 10),
        ),
        (CRISIS_2020, "2020", ("2020-01", "2020-06", 6), ("2020-01", "2020-04", 2)),
    ],
)
def test_recession_periods(
    episode: Episode,
    label: str,
    months: tuple[str, str, int],
    quarters: tuple[str, str, int],
) -> None:
    assert episode.label == label
    for frequency, (first, last, count) in ((M, months), (Q, quarters)):
        periods = episode.recession_periods(frequency)
        assert periods[0] == date.fromisoformat(f"{first}-01")
        assert periods[-1] == date.fromisoformat(f"{last}-01")
        assert len(periods) == len(set(periods)) == count


# --- Section 7: reference periods -----------------------------------------------


@pytest.mark.parametrize(
    ("episode", "monthly", "quarterly"),
    [
        (CRISIS_2008, ("2007-07", "2008-06"), ("2007-07", "2008-04")),
        (CRISIS_2011, ("2010-01", "2010-12"), ("2010-01", "2010-10")),
        (CRISIS_2020, ("2019-01", "2019-12"), ("2019-01", "2019-10")),
    ],
)
def test_reference_periods(
    episode: Episode, monthly: tuple[str, str], quarterly: tuple[str, str]
) -> None:
    for frequency, (first, last), count in ((M, monthly, 12), (Q, quarterly, 4)):
        periods = episode.reference_periods(frequency)
        assert periods[0] == date.fromisoformat(f"{first}-01")
        assert periods[-1] == date.fromisoformat(f"{last}-01")
        assert len(periods) == count


# --- Section 7: comparisons -----------------------------------------------------


def _monthly_series() -> Series:
    """1 to 12 in the 2008 reference (mean 6.5) and 13 to 24 after it (18.5)."""
    return consecutive(M, START, [str(n) for n in range(1, 25)])


def test_averages_monthly() -> None:
    assert compare_averages(
        _monthly_series(), CRISIS_2008, ChangeUnit.POINTS
    ) == Comparison(Decimal("6.5"), Decimal("18.5"), Decimal(12))


def test_points_monthly() -> None:
    assert compare_points(
        _monthly_series(), CRISIS_2008, ChangeUnit.PERCENT
    ) == Comparison(Decimal(12), Decimal(24), Decimal(100))


@pytest.mark.parametrize(
    ("frequency", "expected"),
    [
        (Frequency.MONTHLY, [(2008, 6), (2010, 12), (2019, 12)]),
        (Frequency.QUARTERLY, [(2008, 4), (2010, 10), (2019, 10)]),
    ],
)
def test_period_of_the_reference_point(
    frequency: Frequency, expected: list[tuple[int, int]]
) -> None:
    assert [e.reference_point(frequency) for e in EPISODES] == [
        date(year, month, 1) for year, month in expected
    ]


def test_quarterly_uses_four_quarters_and_the_peak_quarter() -> None:
    series = consecutive(Q, START, ["1", "2", "3", "4", "5", "6", "7", "8"])
    assert compare_averages(series, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
        Decimal("2.5"), Decimal("6.5"), Decimal(4)
    )
    assert compare_points(series, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
        Decimal(4), Decimal(8), Decimal(4)
    )


@pytest.mark.parametrize("remove", [_drop, _empty])
def test_average_with_a_period_missing_is_no_data(
    remove: Callable[[Series, date], Series],
) -> None:
    in_reference = remove(_monthly_series(), date(2007, 10, 1))
    assert compare_averages(in_reference, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
        None, Decimal("18.5"), None
    )
    in_last_year = remove(_monthly_series(), date(2008, 10, 1))
    assert compare_averages(in_last_year, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
        Decimal("6.5"), None, None
    )


def test_empty_last_period_is_no_data() -> None:
    series = _empty(_monthly_series(), date(2009, 6, 1))
    assert compare_averages(series, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
        Decimal("6.5"), None, None
    )
    assert compare_points(series, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
        Decimal(12), None, None
    )


def test_series_that_starts_after_the_reference_is_no_data() -> None:
    series = consecutive(M, date(2010, 1, 1), ["1"] * 12)
    for compare in (compare_averages, compare_points):
        assert compare(series, CRISIS_2008, ChangeUnit.POINTS) == Comparison(
            None, Decimal(1), None
        )


def test_empty_series_is_no_data() -> None:
    for compare in (compare_averages, compare_points):
        assert compare(Series(M, ()), CRISIS_2020, ChangeUnit.POINTS) == Comparison(
            None, None, None
        )
