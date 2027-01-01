"""Response models of GET /indicators and GET /indicators/{id}.

Contract: docs/api/contrato-indicadores.md. The models check what the API
sends: every field is always present, "no data" is null, and nothing is
converted from another type. They do not describe what the frontend accepts:
it must ignore fields it does not know.
"""

from collections.abc import Iterable
from datetime import date
from typing import Annotated, Literal, Self

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)

IndicatorId = Literal[
    "gdp",
    "industrial-production",
    "capital-goods-production",
    "household-consumption",
    "unemployment-rate",
    "construction-employment-expectations",
    "consumer-confidence",
    "capacity-utilisation",
    "household-debt",
    "household-financing-growth",
    "household-saving-rate",
    "doubtful-loans-ratio",
    "home-sales",
    "ten-year-bond-yield",
    "inflation",
    "unemployment-rate-men",
    "unemployment-rate-women",
    "unemployment-rate-under-25",
]
Block = Literal[
    "Actividad",
    "Empleo",
    "Confianza",
    "Hogares y crédito",
    "Vivienda",
    "Mercados y precios",
]
Adjustment = Literal[
    "Desestacionalizada y corregida de calendario",
    "Desestacionalizada",
    "Sin ajustar",
]
ChangeUnitText = Literal["%", "p. p.", "puntos"]
ComparisonBasisText = Literal["point", "average"]
# What the main figure of an indicator measures.
MainMeasureName = Literal["level", "yearly_change", "average"]
SourceName = Literal["Eurostat", "INE", "Banco de España"]

# "2026-10": a full date could change month with the browser's time zone.
Month = Annotated[str, Field(pattern=r"^[0-9]{4}-(0[1-9]|1[0-2])$")]
# "2008-Q3", the counterpart of Month for quarterly series.
Quarter = Annotated[str, Field(pattern=r"^[0-9]{4}-Q[1-4]$")]

Decimals = Annotated[int, Field(ge=0, le=2)]


def _one_decimal(value: float) -> float:
    if round(value, 1) != value:
        raise ValueError("The API sends percentiles rounded to one decimal.")
    return value


Percentile = Annotated[float, AfterValidator(_one_decimal), Field(ge=0, le=100)]


class ContractModel(BaseModel):
    """Strict base: no missing, unknown or converted fields."""

    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class MonthlyObservation(ContractModel):
    """One month of the series; value null means "no data"."""

    period: Month
    value: float | None
    # Exactly as the source gives it (rule R7); null if it gives none.
    flag: str | None


class QuarterlyObservation(ContractModel):
    """One quarter of the series; value null means "no data"."""

    period: Quarter
    value: float | None
    flag: str | None


class Change(ContractModel):
    """Change of the last period, published by the source or calculated (R8).

    value null: the change exists but a figure is missing. A change that the
    indicator does not have (rule R2) is a null instead of this object.
    """

    value: float | None
    unit: ChangeUnitText
    calculated: bool
    # The flag of the published change; always null if we calculate it.
    flag: str | None
    percentile: Percentile | None

    @model_validator(mode="after")
    def _only_published_changes_have_a_flag(self) -> Self:
        if self.calculated and self.flag is not None:
            raise ValueError("A calculated change has no flag from the source.")
        return self


class ComparisonResult(ContractModel):
    """Before the crisis against now (spec section 7)."""

    reference: float | None
    current: float | None
    # Calculated with the exact values and rounded at the end, so it may not
    # match the subtraction of the two rounded figures above.
    difference: float | None
    unit: ChangeUnitText


class _CrisisComparison(ContractModel):
    """The two comparisons with the time before one crisis."""

    label: str
    average: ComparisonResult
    point: ComparisonResult


class MonthlyCrisisComparison(_CrisisComparison):
    """Comparisons of a monthly series with the time before one crisis."""

    # The month of point.reference, even if it has no data.
    point_reference_period: Month


class QuarterlyCrisisComparison(_CrisisComparison):
    """Comparisons of a quarterly series with the time before one crisis."""

    # The quarter of point.reference, even if it has no data.
    point_reference_period: Quarter


class MonthlyEpisode(ContractModel):
    """Months marked as recession, both included (spec section 6)."""

    label: str
    first_month: Month
    last_month: Month


class QuarterlyEpisode(ContractModel):
    """Quarters marked as recession, both included (spec section 6)."""

    label: str
    first_quarter: Quarter
    last_quarter: Quarter


class IndicatorSource(ContractModel):
    """Source of the level; the dates are calendar days in Madrid."""

    name: SourceName
    series_code: str
    url: Annotated[str, Field(pattern=r"^https://")]
    # Null if the source does not publish it (Banco de España, V4).
    updated_on: date | None
    fetched_on: date


class IndicatorSummary(ContractModel):
    """What identifies an indicator; it needs no database."""

    id: IndicatorId
    name: str
    block: Block
    frequency: Literal["M", "Q"]
    # The main indicator this one details; null for the 15 of the dashboard.
    breakdown_of: Literal["unemployment-rate"] | None


class IndicatorListResponse(ContractModel):
    """Body of GET /indicators, in the order of the contract."""

    indicators: list[IndicatorSummary]


class _IndicatorResponse(ContractModel):
    """Fields shared by the monthly and the quarterly answers."""

    id: IndicatorId
    name: str
    # The longer name, only for the indicators whose public name is shorter.
    technical_name: str | None
    what_it_measures: str
    block: Block
    breakdown_of: Literal["unemployment-rate"] | None
    unit: str
    adjustment: Adjustment
    level_decimals: Decimals
    change_decimals: Decimals
    # Which result of "comparisons" is the main one (spec section 7).
    comparison_basis: ComparisonBasisText
    yearly_change: Change | None
    # Of the level, since 2000 (rule R11).
    percentile: Percentile | None
    # Of the level, since 2000, whatever the date filter; null if no period
    # has data. No period: the same figure may appear in several.
    history_minimum: float | None
    history_maximum: float | None
    source: IndicatorSource


class MonthlyIndicatorResponse(_IndicatorResponse):
    """An indicator with monthly data."""

    frequency: Literal["M"]
    # First month with data if it is later than 2000-01 (rule R5).
    late_start: Month | None
    # The last month of the whole series, whatever the date filter.
    latest: MonthlyObservation
    monthly_change: Change | None
    comparisons: list[MonthlyCrisisComparison]
    # Empty if the date filter leaves nothing.
    series: list[MonthlyObservation]
    episodes: list[MonthlyEpisode]

    @model_validator(mode="after")
    def _numbers_are_rounded(self) -> Self:
        _check_decimals(
            self, [self.latest, *self.series], [self.monthly_change, self.yearly_change]
        )
        return self


class QuarterlyIndicatorResponse(_IndicatorResponse):
    """An indicator with quarterly data."""

    frequency: Literal["Q"]
    # First quarter with data if it is later than 2000-Q1 (rule R5).
    late_start: Quarter | None
    # The last quarter of the whole series, whatever the date filter.
    latest: QuarterlyObservation
    quarterly_change: Change | None
    comparisons: list[QuarterlyCrisisComparison]
    # Empty if the date filter leaves nothing.
    series: list[QuarterlyObservation]
    episodes: list[QuarterlyEpisode]

    @model_validator(mode="after")
    def _numbers_are_rounded(self) -> Self:
        _check_decimals(
            self,
            [self.latest, *self.series],
            [self.quarterly_change, self.yearly_change],
        )
        return self


class ErrorResponse(ContractModel):
    """Body of every error, without internal details."""

    detail: str


# OpenAPI tells both shapes apart by the value of "frequency".
IndicatorResponse = Annotated[
    MonthlyIndicatorResponse | QuarterlyIndicatorResponse,
    Field(discriminator="frequency"),
]


def _check_decimals(
    response: MonthlyIndicatorResponse | QuarterlyIndicatorResponse,
    observations: Iterable[MonthlyObservation | QuarterlyObservation],
    changes: Iterable[Change | None],
) -> None:
    """Reject a figure with more decimals than the indicator shows."""
    results = [r for c in response.comparisons for r in (c.average, c.point)]
    levels = [o.value for o in observations]
    levels += [response.history_minimum, response.history_maximum]
    levels += [value for r in results for value in (r.reference, r.current)]
    differences = [c.value for c in changes if c is not None]
    differences += [r.difference for r in results]
    check_rounded(levels, response.level_decimals)
    check_rounded(differences, response.change_decimals)


def check_rounded(values: Iterable[float | None], decimals: int) -> None:
    """ValueError if a figure has more decimals than that."""
    for value in values:
        if value is not None and round(value, decimals) != value:
            raise ValueError(f"{value} has more than {decimals} decimals.")
