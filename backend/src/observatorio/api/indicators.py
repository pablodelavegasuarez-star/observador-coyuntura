"""Endpoints under /indicators: read from storage, calculate, answer.

Contract: docs/api/contrato-tasa-de-paro.md.
"""

import logging
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Final, NoReturn
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError

from observatorio.analytics.changes import ChangeUnit, monthly_change, yearly_change
from observatorio.analytics.episodes import EPISODES
from observatorio.analytics.percentiles import percentile
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import (
    Frequency,
    Observation,
    Series,
    every_period_since_2000,
)
from observatorio.api.unemployment_rate import (
    CalculatedChange,
    CrisisEpisode,
    ErrorResponse,
    MonthlyValue,
    SeriesSource,
    UnemploymentRateResponse,
)
from observatorio.storage.queries import StoredSeries, read_series

SOURCE = "eurostat"
SOURCE_CODE: Final = "une_rt_m.M.SA.TOTAL.PC_ACT.T.ES"
NOT_FOUND = "Indicador no encontrado."
UNAVAILABLE = "Los datos no están disponibles en este momento."

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/indicators")


def get_engine(request: Request) -> Engine | None:
    """The engine created with the application; None without configuration."""
    engine: Engine | None = request.app.state.engine
    return engine


@router.get("/unemployment-rate", responses={503: {"model": ErrorResponse}})
def unemployment_rate(
    engine: Annotated[Engine | None, Depends(get_engine)],
) -> UnemploymentRateResponse:
    """Spanish unemployment rate: last value, changes, percentile and history."""
    if engine is None:
        _unavailable("the database is not configured")
    try:
        stored = read_series(engine, SOURCE, [SOURCE_CODE]).get(SOURCE_CODE)
    except SQLAlchemyError as error:
        _unavailable(f"database error {_describe(error)}")
    if stored is None:
        _unavailable("the series is not in the database")
    return build_response(stored)


@router.get(
    "/{indicator:path}",
    status_code=404,
    response_model=ErrorResponse,
    include_in_schema=False,
)
def unknown_indicator(indicator: str) -> NoReturn:
    """Any other indicator; it must be the last route of the router."""
    raise HTTPException(404, NOT_FOUND)


def build_response(stored: StoredSeries) -> UnemploymentRateResponse:
    """The answer of the contract; 503 if the series has not been loaded."""
    # From before 2000 too: the changes of the year 2000 need it (rule R5).
    history = Series(
        Frequency.MONTHLY,
        tuple(Observation(o.period, o.value) for o in stored.observations),
    )
    shown = every_period_since_2000(history)
    if stored.last_fetched_at is None:
        _unavailable("the series has never been downloaded")
    if not shown.observations:
        _unavailable("the series has no period since 2000-01")

    flags = {o.period: o.flag for o in stored.observations}
    series = [
        MonthlyValue(
            period=_month(o.period),
            value=_number(o.value),
            flag=flags.get(o.period),
        )
        for o in shown.observations
    ]
    updated = stored.source_updated_at
    return UnemploymentRateResponse(
        id="unemployment-rate",
        name="Tasa de paro",
        unit="% de la población activa",
        adjustment="Desestacionalizada",
        frequency="M",
        latest=series[-1],
        monthly_change=_change(monthly_change(history, ChangeUnit.POINTS)),
        yearly_change=_change(yearly_change(history, ChangeUnit.POINTS)),
        percentile=_number(percentile(history)),
        series=series,
        episodes=_episodes(),
        source=SeriesSource(
            name="Eurostat",
            series_code=SOURCE_CODE,
            url="https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table?lang=en",
            updated_on=None if updated is None else _day_in_madrid(updated),
            fetched_on=_day_in_madrid(stored.last_fetched_at),
        ),
    )


def _episodes() -> list[CrisisEpisode]:
    episodes = []
    for episode in EPISODES:
        months = episode.recession_periods(Frequency.MONTHLY)
        episodes.append(
            CrisisEpisode(
                label=episode.label,
                first_month=_month(months[0]),
                last_month=_month(months[-1]),
            )
        )
    return episodes


def _change(changes: Series) -> CalculatedChange:
    """The change of the last month."""
    return CalculatedChange(
        value=_number(changes.observations[-1].value), unit="p. p.", calculated=True
    )


def _number(value: Decimal | None) -> float | None:
    return None if value is None else float(round_half_away(value, 1))


def _month(period: date) -> str:
    return f"{period:%Y-%m}"


def _day_in_madrid(instant: datetime) -> date:
    # Loaded here, not on import: without a time zone database on the server,
    # this endpoint would fail but /health would not.
    return instant.astimezone(ZoneInfo("Europe/Madrid")).date()


def _describe(error: SQLAlchemyError) -> str:
    """Type and SQLSTATE code; never the message, which may name the server."""
    original = getattr(error, "orig", None)
    code = getattr(original, "sqlstate", None)
    return f"{type(original or error).__name__} (SQLSTATE {code})"


def _unavailable(reason: str) -> NoReturn:
    """Answer 503; the reason only goes to the server log."""
    logger.error("Unemployment rate not available: %s.", reason)
    raise HTTPException(503, UNAVAILABLE)
