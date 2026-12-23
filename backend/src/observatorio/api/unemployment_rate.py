"""Response models of GET /indicators/unemployment-rate.

Contract: docs/api/contrato-tasa-de-paro.md. The models check what the API
sends: every field is always present, "no data" is null, and nothing is
converted from another type. They do not describe what the frontend accepts:
it must ignore fields it does not know.
"""

from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field


def _one_decimal(value: float) -> float:
    if round(value, 1) != value:
        raise ValueError("The API sends numbers rounded to one decimal.")
    return value


def _only_boolean(value: object) -> object:
    if not isinstance(value, bool):
        raise ValueError("Expected true, not a value equal to it.")
    return value


# Python treats 1 as equal to True, so Literal[True] alone would accept it.
AlwaysTrue = Annotated[Literal[True], BeforeValidator(_only_boolean)]

# A JSON number, never text. The caller rounds the exact Decimal before
# converting it to float.
OneDecimal = Annotated[float, AfterValidator(_one_decimal)]

# "2026-10": a full date could change month with the browser's time zone.
Month = Annotated[str, Field(pattern=r"^[0-9]{4}-(0[1-9]|1[0-2])$")]


class ContractModel(BaseModel):
    """Strict base: no missing, unknown or converted fields."""

    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class MonthlyValue(ContractModel):
    """One month of the series; value null means "no data"."""

    period: Month
    value: OneDecimal | None
    # Exactly as the source gives it (rule R7); null if it gives none.
    flag: str | None


class CalculatedChange(ContractModel):
    """A change we calculate because the source does not publish it (R8)."""

    value: OneDecimal | None
    unit: Literal["p. p."]
    calculated: AlwaysTrue


class CrisisEpisode(ContractModel):
    """Months marked as recession, both included (spec section 6)."""

    label: str
    first_month: Month
    last_month: Month


class SeriesSource(ContractModel):
    """Where the data comes from; the dates are calendar days in Madrid."""

    name: Literal["Eurostat"]
    series_code: Literal["une_rt_m.M.SA.TOTAL.PC_ACT.T.ES"]
    url: Literal[
        "https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table?lang=en"
    ]
    # Last update according to the source; null if it is not known.
    updated_on: date | None
    fetched_on: date


class UnemploymentRateResponse(ContractModel):
    """Everything the unemployment rate screen shows."""

    id: Literal["unemployment-rate"]
    name: Literal["Tasa de paro"]
    unit: Literal["% de la población activa"]
    adjustment: Literal["Desestacionalizada"]
    frequency: Literal["M"]
    # The last month of the series, even if it is empty (rule R11).
    latest: MonthlyValue
    monthly_change: CalculatedChange
    yearly_change: CalculatedChange
    # Of the level, since 2000-01 (rule R11).
    percentile: Annotated[OneDecimal, Field(ge=0, le=100)] | None
    # Every month from 2000-01 to the last one, without gaps.
    series: Annotated[list[MonthlyValue], Field(min_length=1)]
    episodes: list[CrisisEpisode]
    source: SeriesSource


class ErrorResponse(ContractModel):
    """Body of the 404 and 503 answers, without internal details."""

    detail: str
