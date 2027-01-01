"""Response models of GET /indicators/{id}/main-series.

Contract: docs/api/contrato-indicadores.md. As in indicator_models.py, they
check what the API sends, with one shape for each frequency.
"""

from typing import Annotated, Literal, Self

from pydantic import Field, model_validator

from observatorio.api.indicator_models import (
    ContractModel,
    Decimals,
    IndicatorId,
    MainMeasureName,
    Month,
    MonthlyEpisode,
    MonthlyObservation,
    Quarter,
    QuarterlyEpisode,
    QuarterlyObservation,
    SourceName,
    check_rounded,
)


class MonthlyPoint(ContractModel):
    """One month of the series; value null means "no data"."""

    period: Month
    value: float | None


class QuarterlyPoint(ContractModel):
    """One quarter of the series; value null means "no data"."""

    period: Quarter
    value: float | None


class _MainSeriesResponse(ContractModel):
    """Fields shared by the monthly and the quarterly answers."""

    id: IndicatorId
    name: str
    measure: MainMeasureName
    measure_text: str
    # Of the values of this measure.
    unit: str
    decimals: Decimals
    # Of the measure: a change or an average of ours (rule R8 and P3).
    calculated: bool
    source_name: SourceName


class MonthlyMainSeriesResponse(_MainSeriesResponse):
    """The main figure of a monthly indicator."""

    frequency: Literal["M"]
    # The last one of "series", with its flag (P4).
    latest: MonthlyObservation
    # Oldest first and without gaps.
    series: list[MonthlyPoint]
    episodes: list[MonthlyEpisode]

    @model_validator(mode="after")
    def _numbers_are_rounded(self) -> Self:
        _check_decimals(self)
        return self


class QuarterlyMainSeriesResponse(_MainSeriesResponse):
    """The main figure of a quarterly indicator."""

    frequency: Literal["Q"]
    # The last one of "series", with its flag (P4).
    latest: QuarterlyObservation
    # Oldest first and without gaps.
    series: list[QuarterlyPoint]
    episodes: list[QuarterlyEpisode]

    @model_validator(mode="after")
    def _numbers_are_rounded(self) -> Self:
        _check_decimals(self)
        return self


# OpenAPI tells both shapes apart by the value of "frequency".
MainSeriesResponse = Annotated[
    MonthlyMainSeriesResponse | QuarterlyMainSeriesResponse,
    Field(discriminator="frequency"),
]


def _check_decimals(
    response: MonthlyMainSeriesResponse | QuarterlyMainSeriesResponse,
) -> None:
    values = [response.latest.value, *(o.value for o in response.series)]
    check_rounded(values, response.decimals)
