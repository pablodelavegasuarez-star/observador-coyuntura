"""Response models of GET /situation.

Contract: docs/api/contrato-indicadores.md. As in indicator_models.py, they
check what the API sends.
"""

from typing import Annotated, Literal, Self

from pydantic import Field, model_validator

from observatorio.api.indicator_models import (
    ContractModel,
    Decimals,
    IndicatorId,
    Month,
    Percentile,
    Quarter,
    QuarterlyEpisode,
    check_rounded,
)

MeasureName = Literal["level", "yearly_change"]
BetterName = Literal["higher", "lower", "closer_to_target"]
TrendName = Literal["better", "worse", "same"]
Grade = Annotated[int, Field(ge=1, le=6)]
Amount = Annotated[int, Field(ge=0)]


class JudgedIndicator(ContractModel):
    """What is measured of an indicator and which way is better."""

    id: IndicatorId
    name: str
    frequency: Literal["M", "Q"]
    measure: MeasureName
    # Of the values of this measure.
    unit: str
    decimals: Decimals
    # Of the measure: true only for a change that we calculate (rule R8).
    calculated: bool
    better: BetterName
    # Only with "closer_to_target".
    target: float | None


class NotJudgedIndicator(ContractModel):
    """A main indicator without a known good or bad direction."""

    id: IndicatorId
    name: str


class GradeText(ContractModel):
    """One grade of the position, for the legend."""

    grade: Grade
    text: str


class SituationCounts(ContractModel):
    """How many indicators are in each state, with their two totals."""

    good: Amount
    bad: Amount
    with_position: Amount
    better: Amount
    worse: Amount
    same: Amount
    with_trend: Amount

    @model_validator(mode="after")
    def _totals_match(self) -> Self:
        if self.good + self.bad != self.with_position:
            raise ValueError("with_position is not good + bad.")
        if self.better + self.worse + self.same != self.with_trend:
            raise ValueError("with_trend is not better + worse + same.")
        return self


class IndicatorSituation(ContractModel):
    """One indicator at one moment; null means "no data"."""

    id: IndicatorId
    period: Month | Quarter
    value: float | None
    position: Percentile | None
    position_year_before: Percentile | None
    # Calculated with the exact positions and rounded at the end, so it may
    # not match the subtraction of the two rounded figures above.
    position_change: float | None
    is_good: bool | None
    trend: TrendName | None
    grade: Grade | None
    grade_text: str | None


class TodaySituation(ContractModel):
    """The last period of each indicator."""

    # Null if no indicator has a position, or none has a trend.
    headline: str | None
    # Null if no indicator has a position.
    summary: str | None
    counts: SituationCounts
    indicators: list[IndicatorSituation]


class CrisisSituation(ContractModel):
    """Just before one crisis: the reference point of its episode."""

    label: str
    headline: str
    summary: str | None
    counts: SituationCounts
    indicators: list[IndicatorSituation]


class QuarterPosition(ContractModel):
    """One indicator in one quarter: its last month, if it is monthly."""

    id: IndicatorId
    position: Percentile | None
    grade: Grade | None


class QuarterSituation(ContractModel):
    """One quarter of the history."""

    period: Quarter
    counts: SituationCounts
    indicators: list[QuarterPosition]


class SituationResponse(ContractModel):
    """Body of GET /situation."""

    indicators: list[JudgedIndicator]
    not_judged: list[NotJudgedIndicator]
    grades: Annotated[list[GradeText], Field(min_length=6, max_length=6)]
    episodes: list[QuarterlyEpisode]
    today: TodaySituation
    before_crises: list[CrisisSituation]
    # Oldest first and without gaps; the last one is complete.
    quarters: list[QuarterSituation]

    @model_validator(mode="after")
    def _consistent(self) -> Self:
        decimals = {i.id: i.decimals for i in self.indicators}
        moments = [self.today.indicators, *(c.indicators for c in self.before_crises)]
        ids = [[i.id for i in indicators] for indicators in moments]
        ids += [[i.id for i in quarter.indicators] for quarter in self.quarters]
        if any(found != list(decimals) for found in ids):
            raise ValueError("A moment does not have the same indicators.")
        for found in (found for indicators in moments for found in indicators):
            check_rounded([found.value], decimals[found.id])
            check_rounded([found.position_change], 1)
        return self
