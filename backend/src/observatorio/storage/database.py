"""Database engine construction from environment variables (ADR-013)."""

import os

from sqlalchemy import Engine, create_engine

DATABASE_URL_VARIABLE = "DATABASE_URL"

# Limits of the API connections (see create_read_only_engine).
CONNECT_TIMEOUT_SECONDS = 10
STATEMENT_TIMEOUT_MS = 5_000
POOL_TIMEOUT_SECONDS = 10
POOL_RECYCLE_SECONDS = 240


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


def create_read_only_engine(url: str) -> Engine:
    """Create the engine of the API: read-only sessions and bounded waits.

    Neon suspends an idle database after 5 minutes by default and drops its
    connections, so each one is checked before use and replaced at 4 minutes.
    https://neon.com/docs/connect/connection-latency

    It needs Neon's direct connection: the pooled one rejects these options.
    https://neon.com/docs/connect/connection-errors
    """
    return create_engine(
        url,
        pool_pre_ping=True,
        pool_recycle=POOL_RECYCLE_SECONDS,
        pool_timeout=POOL_TIMEOUT_SECONDS,
        connect_args={
            # Applies to each address the host name resolves to.
            "connect_timeout": CONNECT_TIMEOUT_SECONDS,
            # The server enforces statement_timeout, so it cannot help if the
            # network goes silent. This one is enforced on our side (Linux only).
            "tcp_user_timeout": STATEMENT_TIMEOUT_MS,
            # Second barrier: in production the role can only read anyway.
            "options": (
                "-c timezone=UTC -c default_transaction_read_only=on "
                f"-c statement_timeout={STATEMENT_TIMEOUT_MS}"
            ),
        },
    )
