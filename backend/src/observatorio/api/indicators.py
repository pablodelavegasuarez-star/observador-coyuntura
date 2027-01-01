"""Endpoints under /indicators: check the request, read, calculate, answer.

Contract: docs/api/contrato-indicadores.md. The parameters are checked here
and not by FastAPI, whose automatic answers do not follow the contract: they
come before the 404, they are not in Spanish and they repeat what was sent.
"""

import logging
from collections.abc import Callable, Mapping
from datetime import date
from typing import Annotated, Any, Final, NoReturn

from fastapi import APIRouter, Depends, HTTPException, Path, Request
from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError

from observatorio.analytics.changes import UndefinedChangeError
from observatorio.analytics.series import Frequency
from observatorio.api.answers import NotLoadedError, Stored, build_answer
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.errors import (
    INDICATORS_PATH,
    NOT_ALLOWED,
    NOT_FOUND,
    UNAVAILABLE,
    UNKNOWN_PARAMETER,
    describe,
    error_in_openapi,
    get_engine,
)
from observatorio.api.indicator_models import (
    IndicatorListResponse,
    IndicatorResponse,
    IndicatorSummary,
)
from observatorio.api.main_series import build_main_series_answer
from observatorio.api.main_series_models import MainSeriesResponse
from observatorio.api.moments import build_moments_answer
from observatorio.api.moments_models import MomentsResponse
from observatorio.api.periods import parse_period
from observatorio.storage.queries import read_series

REPEATED_OR_EMPTY = "Parámetro repetido o vacío."
WRONG_PERIOD = {
    Frequency.MONTHLY: "Periodo no válido. Formato esperado: 2008-07.",
    Frequency.QUARTERLY: "Periodo no válido. Formato esperado: 2008-Q3.",
}
WRONG_ORDER = "El periodo inicial es posterior al final."

BY_ID: Final[Mapping[str, Definition]] = {d.id: d for d in DEFINITIONS}

logger = logging.getLogger(__name__)
router = APIRouter(prefix=INDICATORS_PATH, tags=["indicators"])


def _date_parameter(name: str, description: str) -> dict[str, Any]:
    return {
        "name": name,
        "in": "query",
        "required": False,
        "description": f"{description} `2008-07` si la serie es mensual y "
        "`2008-Q3` si es trimestral.",
        "schema": {"type": "string"},
    }


# async: it needs no database, so it must not wait for the threads that a
# database that hangs could use up (see health in main.py).
# With a final slash it is the same list, but OpenAPI only shows one address.
@router.get("/", include_in_schema=False)
@router.get(
    "",
    summary="Lista de los 18 indicadores",
    description="No admite parámetros ni necesita la base de datos. Cualquier "
    f"método distinto de GET responde 405: «{NOT_ALLOWED}»",
    response_description="Los 18 indicadores, en el orden del cuadro",
    responses={422: error_in_openapi("Lleva algún parámetro", UNKNOWN_PARAMETER)},
)
async def list_indicators(request: Request) -> IndicatorListResponse:
    """What identifies each indicator, without data."""
    if request.query_params:
        raise HTTPException(422, UNKNOWN_PARAMETER)
    return IndicatorListResponse(
        indicators=[
            IndicatorSummary(
                id=d.id,
                name=d.texts.name,
                block=d.block,
                frequency=d.frequency.value,
                breakdown_of=d.breakdown_of,
            )
            for d in DEFINITIONS
        ]
    )


IndicatorPathId = Annotated[
    str,
    Path(
        alias="id",
        description="Identificador del indicador",
        json_schema_extra={"enum": list(BY_ID)},
    ),
]


# These two go before the indicator, whose ":path" would also take "gdp/moments".
@router.get(
    "/{id:path}/moments",
    summary="Un indicador hoy, frente a cualquier otro momento",
    description="El último periodo comparado con todos los anteriores desde "
    "2000: valor, diferencia, y el más alto y el más bajo. No admite parámetros. "
    f"Cualquier método distinto de GET responde 405: «{NOT_ALLOWED}»",
    response_description="La comparación: una forma si es mensual y otra si es "
    "trimestral, según `frequency`",
    responses={
        404: error_in_openapi("El indicador no existe", NOT_FOUND),
        422: error_in_openapi("Lleva algún parámetro", UNKNOWN_PARAMETER),
        503: error_in_openapi("No hay datos disponibles", UNAVAILABLE),
    },
)
def read_moments(
    request: Request,
    indicator_id: IndicatorPathId,
    engine: Annotated[Engine | None, Depends(get_engine)],
) -> MomentsResponse:
    """Now against any other period; the checks go in the order of the contract."""
    definition = _find(request, indicator_id)
    if request.query_params:
        raise HTTPException(422, UNKNOWN_PARAMETER)
    return _answer(
        definition, engine, lambda stored: build_moments_answer(definition, stored)
    )


@router.get(
    "/{id:path}/main-series",
    summary="La serie de la cifra principal de un indicador",
    description="La variación anual, la media de 12 meses o el nivel, según el "
    "indicador, en todos los periodos desde 2000. No admite parámetros. "
    f"Cualquier método distinto de GET responde 405: «{NOT_ALLOWED}»",
    response_description="La serie: una forma si es mensual y otra si es "
    "trimestral, según `frequency`",
    responses={
        404: error_in_openapi("El indicador no existe", NOT_FOUND),
        422: error_in_openapi("Lleva algún parámetro", UNKNOWN_PARAMETER),
        503: error_in_openapi("No hay datos disponibles", UNAVAILABLE),
    },
)
def read_main_series(
    request: Request,
    indicator_id: IndicatorPathId,
    engine: Annotated[Engine | None, Depends(get_engine)],
) -> MainSeriesResponse:
    """The main figure in every period; the checks are those of the moments."""
    definition = _find(request, indicator_id)
    if request.query_params:
        raise HTTPException(422, UNKNOWN_PARAMETER)
    return _answer(
        definition, engine, lambda stored: build_main_series_answer(definition, stored)
    )


# ":path" also takes the identifiers with a slash, so they get our 404.
@router.get(
    "/{id:path}",
    summary="Un indicador, con su historia",
    description="Último dato, variaciones, percentiles, comparación con las "
    "crisis e historia desde 2000. `from` y `to` solo recortan `series`. "
    f"Cualquier método distinto de GET responde 405: «{NOT_ALLOWED}»",
    response_description="El indicador: una forma si es mensual y otra si es "
    "trimestral, según `frequency`",
    responses={
        404: error_in_openapi("El indicador no existe", NOT_FOUND),
        422: error_in_openapi(
            "Algún parámetro no es válido",
            UNKNOWN_PARAMETER,
            REPEATED_OR_EMPTY,
            *WRONG_PERIOD.values(),
            WRONG_ORDER,
        ),
        503: error_in_openapi("No hay datos disponibles", UNAVAILABLE),
    },
    openapi_extra={
        "parameters": [
            _date_parameter("from", "Primer periodo de `series`, incluido."),
            _date_parameter("to", "Último periodo de `series`, incluido."),
        ]
    },
)
def read_indicator(
    request: Request,
    indicator_id: IndicatorPathId,
    engine: Annotated[Engine | None, Depends(get_engine)],
) -> IndicatorResponse:
    """One indicator; the checks go in the order of the contract."""
    definition = _find(request, indicator_id)
    first, last = _read_dates(request, definition.frequency)
    return _answer(
        definition, engine, lambda stored: build_answer(definition, stored, first, last)
    )


def _find(request: Request, indicator_id: str) -> Definition:
    """The indicator with that identifier; 404 if there is none."""
    definition = BY_ID.get(indicator_id)
    # The router drops a final line break: "gdp%0A" would arrive as "gdp".
    if definition is None or request.scope["path"].endswith("\n"):
        raise HTTPException(404, NOT_FOUND)
    return definition


def _answer[Answer](
    definition: Definition, engine: Engine | None, build: Callable[[Stored], Answer]
) -> Answer:
    """Read the series of the indicator and build its answer; 503 if it fails."""
    if engine is None:
        _unavailable(definition, "the database is not configured")
    try:
        return build(
            read_series(engine, definition.source.code, definition.series_codes)
        )
    except SQLAlchemyError as error:
        _unavailable(definition, f"database error {describe(error)}")
    except (NotLoadedError, UndefinedChangeError) as error:
        _unavailable(definition, str(error))


def _read_dates(
    request: Request, frequency: Frequency
) -> tuple[date | None, date | None]:
    """The date filter; 422 with the first problem found."""
    sent = request.query_params.multi_items()
    names = [name for name, _ in sent]
    if not {"from", "to"}.issuperset(names):
        raise HTTPException(422, UNKNOWN_PARAMETER)
    if len(set(names)) != len(names) or any(not value for _, value in sent):
        raise HTTPException(422, REPEATED_OR_EMPTY)
    dates = {name: parse_period(value, frequency) for name, value in sent}
    if None in dates.values():
        raise HTTPException(422, WRONG_PERIOD[frequency])
    first, last = dates.get("from"), dates.get("to")
    if first is not None and last is not None and first > last:
        raise HTTPException(422, WRONG_ORDER)
    return first, last


def _unavailable(definition: Definition, reason: str) -> NoReturn:
    """Answer 503; the reason only goes to the server log."""
    logger.error("Indicator %s not available: %s", definition.id, reason)
    raise HTTPException(503, UNAVAILABLE)
