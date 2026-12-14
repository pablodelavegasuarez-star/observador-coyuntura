"""Database engine construction from environment variables (ADR-013)."""

import os

from sqlalchemy import Engine, create_engine

DATABASE_URL_VARIABLE = "DATABASE_URL"


def read_database_url(variable: str = DATABASE_URL_VARIABLE) -> str:
    """Return the connection string stored in an environment variable.

    Raises RuntimeError if the variable is missing or empty, so a missing
    configuration fails loudly instead of falling back to a default database.
    """
    url = os.environ.get(variable, "").strip()
    if not url:
        raise RuntimeError(f"Environment variable {variable} is not set.")
    return url


def create_database_engine(url: str) -> Engine:
    """Create an engine whose sessions use UTC for every timestamp.

    timestamptz values are stored as absolute instants; setting the session
    time zone to UTC makes PostgreSQL also return them in UTC.
    """
    return create_engine(url, connect_args={"options": "-c timezone=UTC"})
