"""Errors that the endpoints of the contract share, as it writes them.

Contract: docs/api/contrato-indicadores.md, "Errores".
"""

from typing import Any, Final

from fastapi import HTTPException, Request
from fastapi.exception_handlers import http_exception_handler
from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import Response

from observatorio.api.indicator_models import ErrorResponse

INDICATORS_PATH: Final = "/indicators"
FRONT_PAGE_PATH: Final = "/front-page"
SITUATION_PATH: Final = "/situation"
NOT_ALLOWED: Final = "Operación no permitida."
NOT_FOUND: Final = "Indicador no encontrado."
UNKNOWN_PARAMETER: Final = "Parámetro desconocido."
UNAVAILABLE: Final = "Los datos no están disponibles en este momento."


def error_in_openapi(description: str, *details: str) -> dict[str, Any]:
    """An error in OpenAPI, with every text it can carry."""
    examples = {
        f"{number}": {"summary": detail, "value": {"detail": detail}}
        for number, detail in enumerate(details, start=1)
    }
    return {
        "model": ErrorResponse,
        "description": description,
        "content": {"application/json": {"examples": examples}},
    }


def get_engine(request: Request) -> Engine | None:
    """The engine created with the application; None without configuration."""
    engine: Engine | None = request.app.state.engine
    return engine


def describe(error: SQLAlchemyError) -> str:
    """Type and SQLSTATE code; never the message, which may name the server."""
    original = getattr(error, "orig", None)
    code = getattr(original, "sqlstate", None)
    return f"{type(original or error).__name__} (SQLSTATE {code})"


async def contract_errors(request: Request, error: Exception) -> Response:
    """Write the errors of the router itself as the contract says.

    A method that is not GET, and the few addresses of an indicator that match
    no route (an identifier with a line break). The other errors are left as
    they are.
    """
    assert isinstance(error, StarletteHTTPException)
    path = request.scope["path"]
    details: dict[int, str] = {}
    if path == INDICATORS_PATH or path.startswith(f"{INDICATORS_PATH}/"):
        details = {404: NOT_FOUND, 405: NOT_ALLOWED}
    elif path.removesuffix("/") in (FRONT_PAGE_PATH, SITUATION_PATH):
        details = {405: NOT_ALLOWED}
    detail = details.get(error.status_code)
    if detail is not None:
        error = HTTPException(error.status_code, detail, error.headers)
    return await http_exception_handler(request, error)
