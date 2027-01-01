"""Today against any other period (spec section 7). All the data is made up.

"Case n" is the row n of the list of cases given by Pablo on 2026-12-30.
"""

from datetime import date
from decimal import Decimal

import pytest
from analytics_helpers import consecutive, monthly

from observatorio.analytics.changes import (
    ChangeUnit,
    UndefinedChangeError,
    yearly_change,
)
from observatorio.analytics.episodes import EPISODES, compare_averages, compare_points
from observatorio.analytics.moments import (
    ComparisonBasis,
    Moment,
    Moments,
    RecordPeriod,
    compare_moments,
    measure_since_2000,
)
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import Frequency, Series, shift_months

M, Q = Frequency.MONTHLY, Frequency.QUARTERLY
POINT, AVERAGE = ComparisonBasis.POINT, ComparisonBasis.AVERAGE
POINTS, PERCENT = ChangeUnit.POINTS, ChangeUnit.PERCENT
JANUARY = date(2026, 1, 1)
SALES_START = date(2007, 1, 1)


def _points(*values: str | None, unit: ChangeUnit = POINTS) -> Moments:
    """Point against point of consecutive months from 2026-01, one decimal."""
    return compare_moments(consecutive(M, JANUARY, list(values)), POINT, unit, 1)


def _month(number: int) -> date:
    return date(2026, number, 1)


def _by_period(result: Moments) -> dict[date, Moment]:
    return {m.period: m for m in result.moments}


def _long(frequency: Frequency, start: date, count: int) -> Series:
    """Values that go up and down, always above zero."""
    return consecutive(
        frequency, start, [str(100 + (i * 37) % 50) for i in range(count)]
    )


@pytest.mark.parametrize("unit", list(ChangeUnit))
def test_a_year_ago_is_the_yearly_change(unit: ChangeUnit) -> None:
    """Case 1."""
    series = _long(M, date(1999, 1, 1), 334)
    last = series.observations[-1].period

    result = compare_moments(series, POINT, unit, 1)

    a_year_ago = _by_period(result)[shift_months(last, -12)]
    assert a_year_ago.difference == yearly_change(series, unit).observations[-1].value
    # From 2000 to the period before the last one (rule R5).
    assert result.moments[0].period == date(2000, 1, 1)
    assert result.moments[-1].period == shift_months(last, -1)
    assert result.current.period == last


@pytest.mark.parametrize("unit", list(ChangeUnit))
@pytest.mark.parametrize(
    ("series", "basis"),
    [
        (_long(M, date(1999, 1, 1), 334), POINT),
        (_long(Q, date(1999, 1, 1), 111), POINT),
        (_long(M, SALES_START, 238), AVERAGE),
    ],
    ids=["monthly", "quarterly", "averages"],
)
def test_the_crises_are_the_same_as_in_the_comparisons(
    series: Series, basis: ComparisonBasis, unit: ChangeUnit
) -> None:
    """Case 2."""
    compare = compare_points if basis is POINT else compare_averages

    result = compare_moments(series, basis, unit, 1)

    for episode in EPISODES:
        expected = compare(series, episode, unit)
        moment = _by_period(result)[episode.reference_point(series.frequency)]
        assert (moment.value, result.current.value, moment.difference) == (
            expected.reference,
            expected.current,
            expected.difference,
        )
        assert moment.difference is not None


def test_quarterly_series_goes_by_quarters() -> None:
    """Case 3."""
    series = consecutive(Q, date(2025, 10, 1), ["10", "12", "11"])

    result = compare_moments(series, POINT, POINTS, 1)

    assert result.moments == (
        Moment(date(2025, 10, 1), Decimal(10), Decimal(1)),
        Moment(date(2026, 1, 1), Decimal(12), Decimal(-1)),
    )
    assert result.current.period == date(2026, 4, 1)


def test_repeated_records_are_the_most_recent_period() -> None:
    """Case 4."""
    result = _points("9", "2", "9", "2", "5")

    assert result.highest == RecordPeriod(_month(3), is_current=False)
    assert result.lowest == RecordPeriod(_month(4), is_current=False)
    assert (result.minimum, result.maximum) == (Decimal(2), Decimal(9))


def test_values_that_look_the_same_are_a_tie() -> None:
    """The exact record is the first one, but the screen shows both the same."""
    # They look like -5.1, -5.1 and 9.2, 9.2.
    result = _points("-5.14", "-5.06", "9.24", "9.16", "1")

    assert result.lowest == RecordPeriod(_month(2), is_current=False)
    assert result.highest == RecordPeriod(_month(4), is_current=False)


def test_current_record() -> None:
    """Case 5."""
    highest, lowest = _points("3", "8", "8.1"), _points("3", "8", "2.9")

    assert highest.highest == RecordPeriod(_month(3), is_current=True)
    assert highest.lowest == RecordPeriod(_month(1), is_current=False)
    # The current value also counts for the scale of the bars.
    assert highest.maximum == Decimal("8.1")
    assert lowest.lowest == RecordPeriod(_month(3), is_current=True)
    assert lowest.highest == RecordPeriod(_month(2), is_current=False)
    assert lowest.minimum == Decimal("2.9")


def test_current_value_that_ties_is_not_the_record() -> None:
    """Case 6."""
    highest, lowest = _points("8", "8", "3", "8"), _points("3", "3", "8", "3")

    assert highest.highest == RecordPeriod(_month(2), is_current=False)
    assert lowest.lowest == RecordPeriod(_month(2), is_current=False)


def test_current_record_only_in_hidden_decimals_is_not_a_record() -> None:
    # 8.04 and 8.01 look like 8.0; 2.96 and 2.99 look like 3.0.
    highest, lowest = _points("8.01", "5", "8.04"), _points("2.99", "5", "2.96")

    assert highest.highest == RecordPeriod(_month(1), is_current=False)
    assert lowest.lowest == RecordPeriod(_month(1), is_current=False)
    # The difference is still exact.
    assert highest.moments[0].difference == Decimal("0.03")


def test_visible_decimals_are_those_of_the_indicator() -> None:
    series = consecutive(M, JANUARY, ["8.01", "5", "8.04"])

    result = compare_moments(series, POINT, POINTS, 2)

    assert result.highest == RecordPeriod(_month(3), is_current=True)


def test_empty_last_period_has_no_differences() -> None:
    """Case 7."""
    result = _points("3", "8", None)

    assert (result.current.period, result.current.value) == (_month(3), None)
    assert result.moments == (
        Moment(_month(1), Decimal(3), None),
        Moment(_month(2), Decimal(8), None),
    )
    assert result.highest == RecordPeriod(_month(2), is_current=False)
    assert result.lowest == RecordPeriod(_month(1), is_current=False)
    assert (result.minimum, result.maximum) == (Decimal(3), Decimal(8))


@pytest.mark.parametrize(
    "series",
    [
        monthly({"2026-01": "3", "2026-02": None, "2026-03": "8", "2026-04": "5"}),
        monthly({"2026-01": "3", "2026-03": "8", "2026-04": "5"}),
    ],
    ids=["empty", "missing"],
)
def test_period_without_data_stays_in_the_list(series: Series) -> None:
    """Case 8."""
    result = compare_moments(series, POINT, POINTS, 1)

    assert result.moments == (
        Moment(_month(1), Decimal(3), Decimal(2)),
        Moment(_month(2), None, None),
        Moment(_month(3), Decimal(8), Decimal(-3)),
    )
    assert result.highest == RecordPeriod(_month(3), is_current=False)
    assert result.lowest == RecordPeriod(_month(1), is_current=False)


def _sales(empty: date | None = None) -> Series:
    values: list[str | None] = [str(100 + i) for i in range(48)]
    if empty is not None:
        values[(empty.year - 2007) * 12 + empty.month - 1] = None
    return consecutive(M, SALES_START, values)


def test_averages_start_when_there_are_twelve_months() -> None:
    """Case 9."""
    result = compare_moments(_sales(), AVERAGE, PERCENT, 0)

    # 100 to 111, against 136 to 147.
    assert result.moments[0] == Moment(
        date(2007, 12, 1), Decimal("105.5"), Decimal(36) * 100 / Decimal("105.5")
    )
    assert result.current.value == Decimal("141.5")
    # The scale is that of the averages, not that of the months.
    assert (result.minimum, result.maximum) == (Decimal("105.5"), Decimal("141.5"))


def test_empty_month_leaves_twelve_averages_without_data() -> None:
    """Case 9."""
    empty = date(2008, 6, 1)

    result = compare_moments(_sales(empty), AVERAGE, PERCENT, 0)

    without = [m.period for m in result.moments if m.value is None]
    assert without == [shift_months(empty, i) for i in range(12)]
    assert all((m.difference is None) == (m.value is None) for m in result.moments)


def test_empty_month_in_the_last_twelve_leaves_no_current_average() -> None:
    """Case 10."""
    result = compare_moments(_sales(date(2010, 1, 1)), AVERAGE, PERCENT, 0)

    assert (result.current.period, result.current.value) == (date(2010, 12, 1), None)
    assert {m.difference for m in result.moments} == {None}
    assert result.moments[0].value == Decimal("105.5")


def test_averages_use_the_months_before_2000() -> None:
    series = _long(M, date(1999, 1, 1), 24)

    result = compare_moments(series, AVERAGE, POINTS, 1)

    assert result.moments[0].period == date(2000, 1, 1)
    assert result.moments[0].value is not None


def test_records_do_not_go_before_2000() -> None:
    series = monthly({"1999-12": "99", "2000-01": "3", "2000-02": "5", "2000-03": "4"})

    result = compare_moments(series, POINT, POINTS, 1)

    assert result.highest == RecordPeriod(date(2000, 2, 1), is_current=False)
    assert result.maximum == Decimal(5)


def test_negative_values() -> None:
    """Case 11."""
    result = _points("-20", "-3", "4", "-7.5")

    assert [m.difference for m in result.moments] == [
        Decimal("12.5"),
        Decimal("-4.5"),
        Decimal("-11.5"),
    ]
    assert result.lowest == RecordPeriod(_month(1), is_current=False)
    assert result.highest == RecordPeriod(_month(3), is_current=False)


def test_exact_difference_rules_over_the_visible_values() -> None:
    """Case 13."""
    result = _points("10.04", "10.46")

    # 10.0 and 10.5 on the screen, but the difference is 0.4 and not 0.5.
    difference = result.moments[0].difference
    assert difference is not None
    assert round_half_away(difference, 1) == Decimal("0.4")


@pytest.mark.parametrize(
    ("series", "basis"),
    [
        (consecutive(M, JANUARY, ["5"]), POINT),
        (consecutive(M, SALES_START, ["5"] * 11), AVERAGE),
        # The only average is the current one.
        (consecutive(M, SALES_START, ["5"] * 12), AVERAGE),
    ],
    ids=["one period", "no average", "one average"],
)
def test_nothing_to_compare_with(series: Series, basis: ComparisonBasis) -> None:
    """Case 14."""
    result = compare_moments(series, basis, POINTS, 1)

    assert result.moments == ()
    assert result.highest is None and result.lowest is None


def test_periods_without_any_value_are_listed_empty() -> None:
    """Cases 8 and 14: there are periods, but nothing to compare with."""
    result = _points(None, None, "5")

    assert result.moments == (
        Moment(_month(1), None, None),
        Moment(_month(2), None, None),
    )
    assert result.highest is None and result.lowest is None
    assert (result.minimum, result.maximum) == (Decimal(5), Decimal(5))


def test_history_without_any_value_has_no_scale() -> None:
    result = _points(None, None)

    assert result.minimum is None and result.maximum is None


@pytest.mark.parametrize("base", ["0", "-1"])
def test_percent_over_a_base_not_above_zero_is_rejected(base: str) -> None:
    """Case 15."""
    with pytest.raises(UndefinedChangeError):
        _points("3", base, "5", unit=PERCENT)


def test_series_without_periods_since_2000_is_rejected() -> None:
    with pytest.raises(ValueError, match="no period since 2000"):
        compare_moments(monthly({"1999-12": "5"}), POINT, POINTS, 1)


# --- The measure of every period, also for the main series ---


def test_averages_start_with_the_first_whole_year() -> None:
    """Case 11 of 2027-01-01: an empty month leaves its 12 averages empty."""
    values: list[str | None] = ["12"] * 40
    values[14] = None

    found = measure_since_2000(consecutive(M, SALES_START, values), AVERAGE)

    assert found.observations[0].period == date(2007, 12, 1)
    assert found.observations[-1].period == shift_months(SALES_START, 39)
    empty = [o.period for o in found.observations if o.value is None]
    assert empty == [shift_months(SALES_START, 14 + i) for i in range(12)]


def test_the_last_period_is_always_there() -> None:
    """With less than a year there is no average, but there is a last period."""
    found = measure_since_2000(consecutive(M, SALES_START, ["5"] * 3), AVERAGE)

    assert [(o.period, o.value) for o in found.observations] == [
        (date(2007, 3, 1), None)
    ]


def test_the_point_is_the_value_since_2000() -> None:
    series = consecutive(Q, date(1999, 10, 1), ["1", "2", None, "4"])

    found = measure_since_2000(series, POINT)

    assert found.observations == series.observations[1:]
