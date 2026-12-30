"""Response models of GET /indicators/{id}/moments.

Contract: docs/api/contrato-indicadores.md. As in indicator_models.py, they
check what the API sends, with one shape for each frequency.
"""

from typing import Annotated, Literal, Self

from pydantic import Field, model_validator

from observatorio.api.indicator_models import (
    ChangeUnitText,
    ComparisonBasisText,
    ContractModel,
    Decimals,
    IndicatorId,
    Month,
    Quarter,
    check_rounded,
)


class MonthlyCurrent(ContractModel):
    """The last month and its value; null means "no data"."""

    period: Month
    value: float | None


class QuarterlyCurrent(ContractModel):
    """The last quarter and its value; null means "no data"."""

    period: Quarter
    value: float | None


class MonthlyMoment(ContractModel):
    """One earlier month; the difference goes from then to now."""

    period: Month
    value: float | None
    # Calculated with the exact values and rounded at the end.
    difference: float | None


class QuarterlyMoment(ContractModel):
    """One earlier quarter; the difference goes from then to now."""

    period: Quarter
    value: float | None
    difference: float | None


class MonthlyRecord(ContractModel):
    """The month of a record; the most recent one if several look the same."""

    period: Month
    is_current: bool


class QuarterlyRecord(ContractModel):
    """The quarter of a record; the most recent one if several look the same."""

    period: Quarter
    is_current: bool


class _MomentsResponse(ContractModel):
    """Fields shared by the monthly and the quarterly answers."""

    id: IndicatorId
    # "average": every value is that of the 12 months that end with its period.
    basis: ComparisonBasisText
    # Of the values; that of the differences may be another one (rule R4).
    unit: str
    difference_unit: ChangeUnitText
    level_decimals: Decimals
    change_decimals: Decimals
    # Of the measure compared, the current value included.
    minimum: float | None
    maximum: float | None


class MonthlyMomentsResponse(_MomentsResponse):
    """Today against any other month."""

    frequency: Literal["M"]
    current: MonthlyCurrent
    # Null if no earlier month has data.
    highest: MonthlyRecord | None
    lowest: MonthlyRecord | None
    # Oldest first and without gaps; the last month is not here.
    moments: list[MonthlyMoment]

    @model_validator(mode="after")
    def _numbers_are_rounded(self) -> Self:
        _check_decimals(self)
        return self


class QuarterlyMomentsResponse(_MomentsResponse):
    """Today against any other quarter."""

    frequency: Literal["Q"]
    current: QuarterlyCurrent
    # Null if no earlier quarter has data.
    highest: QuarterlyRecord | None
    lowest: QuarterlyRecord | None
    # Oldest first and without gaps; the last quarter is not here.
    moments: list[QuarterlyMoment]

    @model_validator(mode="after")
    def _numbers_are_rounded(self) -> Self:
        _check_decimals(self)
        return self


# OpenAPI tells both shapes apart by the value of "frequency".
MomentsResponse = Annotated[
    MonthlyMomentsResponse | QuarterlyMomentsResponse,
    Field(discriminator="frequency"),
]


def _check_decimals(
    response: MonthlyMomentsResponse | QuarterlyMomentsResponse,
) -> None:
    levels = [m.value for m in response.moments]
    levels += [response.current.value, response.minimum, response.maximum]
    check_rounded(levels, response.level_decimals)
    check_rounded([m.difference for m in response.moments], response.change_decimals)
