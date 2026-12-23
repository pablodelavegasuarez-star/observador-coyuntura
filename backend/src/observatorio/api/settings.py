"""Configuration of the API, read from environment variables.

A wrong value never stops the API: it is ignored, and the log says so without
showing it, because it could hold a password.
"""

import logging
import os

from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError

from observatorio.storage.database import (
    DATABASE_URL_VARIABLE,
    create_read_only_engine,
    read_database_url,
)

CORS_ALLOWED_ORIGINS_VARIABLE = "CORS_ALLOWED_ORIGINS"

logger = logging.getLogger(__name__)


def read_allowed_origins() -> list[str]:
    """Origins that may call the API from a browser; none by default."""
    origins = []
    entries = os.environ.get(CORS_ALLOWED_ORIGINS_VARIABLE, "").split(",")
    for number, entry in enumerate(entries, start=1):
        origin = entry.strip()
        if not origin:
            continue
        # The browser sends the origin without a final slash, so one written
        # with it would never match.
        if "*" in origin or origin.endswith("/"):
            logger.warning(
                "%s: entry %d ignored; '*' and a final slash are not allowed.",
                CORS_ALLOWED_ORIGINS_VARIABLE,
                number,
            )
            continue
        origins.append(origin)
    return origins


def create_engine_from_environment() -> Engine | None:
    """The database engine, or None if DATABASE_URL is missing or not valid.

    It does not connect: the first request does.
    """
    try:
        url = read_database_url()
    except RuntimeError:
        logger.warning("%s is not set: no data available.", DATABASE_URL_VARIABLE)
        return None
    try:
        return create_read_only_engine(url)
    # ValueError: wrong port. ImportError: driver that is not installed.
    except (SQLAlchemyError, ValueError, ImportError) as error:
        logger.error(
            "%s is not valid (%s): no data available.",
            DATABASE_URL_VARIABLE,
            type(error).__name__,
        )
        return None
