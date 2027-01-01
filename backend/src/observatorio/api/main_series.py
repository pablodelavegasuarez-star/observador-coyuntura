"""Build the answer of GET /indicators/{id}/main-series.

The same figure that the page shows first, in every period. Every calculation
is done by analytics with exact values; numbers are rounded here at the end.
"""

from typing import TypedDict

from observatorio.analytics.changes import yearly_change
from observatorio.analytics.moments import ComparisonBasis, measure_since_2000
from observatorio.analytics.series import (
    Frequency,
    Observation,
    every_period_since_2000,
)
from observatorio.api.answers import (
    Stored,
    changes_up_to_latest,
    checked_history,
    episode_limits,
    flag_at,
    rounded_number,
)
from observatorio.api.definitions import Definition, Published
from observatorio.api.indicator_models import (
    IndicatorId,
    MainMeasureName,
    MonthlyEpisode,
    MonthlyObservation,
    QuarterlyEpisode,
    QuarterlyObservation,
    SourceName,
)
from observatorio.api.main_series_models import (
    MonthlyMainSeriesResponse,
    MonthlyPoint,
    QuarterlyMainSeriesResponse,
    QuarterlyPoint,
)
from observatorio.api.periods import period_text


class _CommonFields(TypedDict):
    """Fields with the same type in the monthly and the quarterly answers."""

    id: IndicatorId
    name: str
    measure: MainMeasureName
    measure_text: str
    unit: str
    decimals: int
    calculated: bool
    source_name: SourceName


def build_main_series_answer(
    definition: Definition, stored: Stored
) -> MonthlyMainSeriesResponse | QuarterlyMainSeriesResponse:
    """The answer of the contract.

    NotLoadedError if a series is missing, as in the answer of the indicator,
    and UndefinedChangeError if a yearly change that we calculate has a zero
    or negative base (rule R4).
    """
    measure = definition.main_measure
    is_change = measure == "yearly_change"
    published = _published_code(definition)
    decimals = definition.change_decimals if is_change else definition.level_decimals
    points = _points(definition, stored)
    common = _CommonFields(
        id=definition.id,
        name=definition.texts.name,
        measure=measure,
        measure_text=definition.texts.main_measure,
        unit=definition.change_unit if is_change else definition.unit,
        decimals=decimals,
        calculated=measure != "level" and published is None,
        source_name=definition.source.name,
    )
    # What we calculate has the flag of the level it comes from (P4).
    flag = flag_at(stored[published or definition.series_code], points[-1].period)
    values = [
        (
            period_text(o.period, definition.frequency),
            rounded_number(o.value, decimals),
        )
        for o in points
    ]
    last, last_value = values[-1]
    episodes = episode_limits(definition.frequency)

    if definition.frequency is Frequency.MONTHLY:
        return MonthlyMainSeriesResponse(
            **common,
            frequency="M",
            latest=MonthlyObservation(period=last, value=last_value, flag=flag),
            series=[MonthlyPoint(period=p, value=value) for p, value in values],
            episodes=[
                MonthlyEpisode(label=label, first_month=start, last_month=end)
                for label, start, end in episodes
            ],
        )
    return QuarterlyMainSeriesResponse(
        **common,
        frequency="Q",
        latest=QuarterlyObservation(period=last, value=last_value, flag=flag),
        series=[QuarterlyPoint(period=p, value=value) for p, value in values],
        episodes=[
            QuarterlyEpisode(label=label, first_quarter=start, last_quarter=end)
            for label, start, end in episodes
        ],
    )


def _published_code(definition: Definition) -> str | None:
    """The series of the source with the main figure, if it is not the level."""
    origin = definition.yearly_change
    if definition.main_measure == "yearly_change" and isinstance(origin, Published):
        return origin.series_code
    return None


def _points(definition: Definition, stored: Stored) -> tuple[Observation, ...]:
    """The measure since 2000, not rounded, up to the last period of the level."""
    history = checked_history(definition, stored)
    if definition.main_measure == "average":
        found = measure_since_2000(history, ComparisonBasis.AVERAGE)
    elif definition.main_measure == "yearly_change":
        origin = definition.yearly_change
        assert origin is not None, "its main figure is a change that it has"
        found = every_period_since_2000(
            changes_up_to_latest(definition, origin, yearly_change, history, stored)
        )
    else:
        found = every_period_since_2000(history)
    return found.observations
