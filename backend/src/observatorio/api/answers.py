"""Build the answer of any indicator from its definition and its stored series.

The same code for the 18: what changes from one to another is in
definitions.py. Every calculation is done by analytics with exact values;
numbers are rounded here at the end, when they are written in the answer.
"""

from collections.abc import Callable, Mapping
from datetime import date, datetime
from decimal import Decimal
from typing import Literal, TypedDict
from zoneinfo import ZoneInfo

from observatorio.analytics.changes import (
    ChangeUnit,
    monthly_change,
    quarterly_change,
    yearly_change,
)
from observatorio.analytics.episodes import (
    EPISODES,
    Comparison,
    Episode,
    compare_averages,
    compare_points,
)
from observatorio.analytics.extremes import extremes
from observatorio.analytics.percentiles import percentile
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import (
    HISTORY_START,
    Frequency,
    Observation,
    Series,
    between,
    ending_at,
    every_period_since_2000,
)
from observatorio.api.definitions import (
    Calculated,
    ChangeOrigin,
    Definition,
    Published,
)
from observatorio.api.indicator_models import (
    Adjustment,
    Block,
    Change,
    ComparisonBasisText,
    ComparisonResult,
    IndicatorId,
    IndicatorSource,
    MonthlyCrisisComparison,
    MonthlyEpisode,
    MonthlyIndicatorResponse,
    MonthlyObservation,
    QuarterlyCrisisComparison,
    QuarterlyEpisode,
    QuarterlyIndicatorResponse,
    QuarterlyObservation,
)
from observatorio.api.periods import period_text
from observatorio.storage.queries import StoredSeries

PERCENTILE_DECIMALS = 1


class NotLoadedError(Exception):
    """A series that the indicator needs has no data yet."""


Stored = Mapping[str, StoredSeries]


class _CommonFields(TypedDict):
    """Fields with the same type in the monthly and the quarterly answers."""

    id: IndicatorId
    name: str
    technical_name: str | None
    what_it_measures: str
    block: Block
    breakdown_of: Literal["unemployment-rate"] | None
    unit: str
    adjustment: Adjustment
    level_decimals: int
    change_decimals: int
    comparison_basis: ComparisonBasisText
    yearly_change: Change | None
    percentile: float | None
    history_minimum: float | None
    history_maximum: float | None
    source: IndicatorSource


def build_answer(
    definition: Definition,
    stored: Stored,
    first: date | None,
    last: date | None,
) -> MonthlyIndicatorResponse | QuarterlyIndicatorResponse:
    """The answer of the contract; first and last only cut the "series" field.

    NotLoadedError if a series is missing, and UndefinedChangeError if a
    percent change has a zero or negative base (rule R4).
    """
    history = checked_history(definition, stored)
    level = stored[definition.series_code]
    shown = every_period_since_2000(history)
    start, latest = shown.observations[0].period, shown.observations[-1]
    filtered = between(shown, first, last).observations
    flags = {o.period: o.flag for o in level.observations}

    found = extremes(history)
    lowest, highest = (found.minimum, found.maximum) if found else (None, None)

    common = _CommonFields(
        id=definition.id,
        name=definition.texts.name,
        technical_name=definition.texts.technical_name,
        what_it_measures=definition.texts.what_it_measures,
        block=definition.block,
        breakdown_of=definition.breakdown_of,
        unit=definition.unit,
        adjustment=definition.adjustment,
        level_decimals=definition.level_decimals,
        change_decimals=definition.change_decimals,
        comparison_basis=definition.comparison_basis.value,
        yearly_change=_change(
            definition, definition.yearly_change, yearly_change, history, stored
        ),
        percentile=rounded_number(percentile(history), PERCENTILE_DECIMALS),
        history_minimum=rounded_number(lowest, definition.level_decimals),
        history_maximum=rounded_number(highest, definition.level_decimals),
        source=_source(definition, level),
    )

    def text(period: date) -> str:
        return period_text(period, definition.frequency)

    late_start = text(start) if start > HISTORY_START else None
    episodes = episode_limits(definition.frequency)

    comparisons = _comparisons(definition, history)

    if definition.frequency is Frequency.MONTHLY:

        def month(o: Observation) -> MonthlyObservation:
            return MonthlyObservation(
                period=text(o.period),
                value=rounded_number(o.value, definition.level_decimals),
                flag=flags.get(o.period),
            )

        return MonthlyIndicatorResponse(
            **common,
            frequency="M",
            late_start=late_start,
            latest=month(latest),
            monthly_change=_change(
                definition, definition.short_change, monthly_change, history, stored
            ),
            comparisons=[
                MonthlyCrisisComparison(
                    label=episode.label,
                    average=average,
                    point=point,
                    point_reference_period=text(reference),
                )
                for episode, average, point, reference in comparisons
            ],
            series=[month(o) for o in filtered],
            episodes=[
                MonthlyEpisode(label=label, first_month=start, last_month=end)
                for label, start, end in episodes
            ],
        )

    def quarter(o: Observation) -> QuarterlyObservation:
        return QuarterlyObservation(
            period=text(o.period),
            value=rounded_number(o.value, definition.level_decimals),
            flag=flags.get(o.period),
        )

    return QuarterlyIndicatorResponse(
        **common,
        frequency="Q",
        late_start=late_start,
        latest=quarter(latest),
        quarterly_change=_change(
            definition, definition.short_change, quarterly_change, history, stored
        ),
        comparisons=[
            QuarterlyCrisisComparison(
                label=episode.label,
                average=average,
                point=point,
                point_reference_period=text(reference),
            )
            for episode, average, point, reference in comparisons
        ],
        series=[quarter(o) for o in filtered],
        episodes=[
            QuarterlyEpisode(label=label, first_quarter=start, last_quarter=end)
            for label, start, end in episodes
        ],
    )


def checked_history(definition: Definition, stored: Stored) -> Series:
    """The level, also from before 2000: the changes of 2000 need it (rule R5).

    NotLoadedError if any of the series that the indicator needs is missing.
    """
    for code in definition.series_codes:
        _check_loaded(code, stored.get(code), definition.frequency)
    return _series(stored[definition.series_code], definition.frequency)


def changes_up_to_latest(
    definition: Definition,
    origin: Published | Calculated,
    calculate: Callable[[Series, ChangeUnit], Series],
    history: Series,
    stored: Stored,
) -> Series:
    """Every change, not rounded, published or calculated.

    It ends at the last period of the level. The ingestion stores each series
    on its own, so the published one may end before or after: only that period
    counts, and it is empty if it is missing.
    """
    if isinstance(origin, Published):
        published = _series(stored[origin.series_code], definition.frequency)
        return ending_at(published, history.observations[-1].period)
    return calculate(history, definition.calculation_unit)


def episode_limits(frequency: Frequency) -> list[tuple[str, str, str]]:
    """Label, first and last period of each crisis, both included."""
    return [
        (
            e.label,
            period_text(periods[0], frequency),
            period_text(periods[-1], frequency),
        )
        for e in EPISODES
        if (periods := e.recession_periods(frequency))
    ]


def flag_at(stored: StoredSeries, period: date) -> str | None:
    """The flag of the source in that exact period."""
    return next((o.flag for o in stored.observations if o.period == period), None)


def _check_loaded(code: str, stored: StoredSeries | None, frequency: Frequency) -> None:
    if stored is None:
        raise NotLoadedError(f"series {code} is not in the database")
    if stored.last_fetched_at is None:
        raise NotLoadedError(f"series {code} has never been downloaded")
    if not every_period_since_2000(_series(stored, frequency)).observations:
        raise NotLoadedError(f"series {code} has no period since 2000")


def _series(stored: StoredSeries, frequency: Frequency) -> Series:
    return Series(
        frequency, tuple(Observation(o.period, o.value) for o in stored.observations)
    )


def _change(
    definition: Definition,
    origin: ChangeOrigin,
    calculate: Callable[[Series, ChangeUnit], Series],
    history: Series,
    stored: Stored,
) -> Change | None:
    """The change of the last period of the level, published or calculated."""
    if origin is None:
        return None
    changes = changes_up_to_latest(definition, origin, calculate, history, stored)
    flag = None
    if isinstance(origin, Published):
        flag = flag_at(stored[origin.series_code], history.observations[-1].period)
    return Change(
        value=rounded_number(
            changes.observations[-1].value, definition.change_decimals
        ),
        unit=definition.change_unit,
        calculated=not isinstance(origin, Published),
        flag=flag,
        percentile=rounded_number(percentile(changes), PERCENTILE_DECIMALS),
    )


def _comparisons(
    definition: Definition, history: Series
) -> list[tuple[Episode, ComparisonResult, ComparisonResult, date]]:
    """Per crisis: average, point and the period of the point before it."""
    unit = definition.calculation_unit

    def result(comparison: Comparison) -> ComparisonResult:
        return ComparisonResult(
            reference=rounded_number(comparison.reference, definition.level_decimals),
            current=rounded_number(comparison.current, definition.level_decimals),
            difference=rounded_number(
                comparison.difference, definition.change_decimals
            ),
            unit=definition.change_unit,
        )

    return [
        (
            episode,
            result(compare_averages(history, episode, unit)),
            result(compare_points(history, episode, unit)),
            episode.reference_point(definition.frequency),
        )
        for episode in EPISODES
    ]


def _source(definition: Definition, level: StoredSeries) -> IndicatorSource:
    updated, fetched = level.source_updated_at, level.last_fetched_at
    if fetched is None:
        raise NotLoadedError("the level has never been downloaded")
    return IndicatorSource(
        name=definition.source.name,
        series_code=definition.series_code,
        url=definition.url,
        updated_on=None if updated is None else day_in_madrid(updated),
        fetched_on=day_in_madrid(fetched),
    )


def rounded_number(value: Decimal | None, decimals: int) -> float | None:
    """The figure as it is sent; the calculations stay exact."""
    return None if value is None else float(round_half_away(value, decimals))


def day_in_madrid(instant: datetime) -> date:
    """The calendar day of an instant in Madrid."""
    # Loaded here, not on import: without a time zone database on the server,
    # the indicators would fail but /health would not.
    return instant.astimezone(ZoneInfo("Europe/Madrid")).date()
