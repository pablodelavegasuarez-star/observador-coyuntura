"""Shared fixtures for the tests that use PostgreSQL.

The database tests read their connection string from TEST_DATABASE_URL, never
from DATABASE_URL. They fail (not skip) if it is missing, and refuse to run if
it does not point to a local database whose name ends in "_test": the tests
create and drop tables, and must never reach Neon or the development database
by mistake (ADR-009).
"""

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic.config import Config
from sqlalchemy import Engine, inspect
from sqlalchemy.engine import make_url

from observatorio.storage.database import create_database_engine

TEST_DATABASE_URL_VARIABLE = "TEST_DATABASE_URL"
LOCAL_HOSTS = frozenset({"localhost", "127.0.0.1", "::1"})
TEST_DATABASE_SUFFIX = "_test"
ALEMBIC_INI = Path(__file__).resolve().parents[1] / "alembic.ini"


def local_test_database_url() -> str:
    """Return TEST_DATABASE_URL after checking that it is safe to use."""
    url = os.environ.get(TEST_DATABASE_URL_VARIABLE, "").strip()
    if not url:
        pytest.fail(
            f"{TEST_DATABASE_URL_VARIABLE} is not set. Database tests fail instead "
            "of being skipped; see CLAUDE.md to prepare the test database.",
            pytrace=False,
        )
    parsed = make_url(url)
    if parsed.host not in LOCAL_HOSTS:
        pytest.fail(
            f"Refusing to run: {TEST_DATABASE_URL_VARIABLE} points to host "
            f"{parsed.host!r}; only {sorted(LOCAL_HOSTS)} are allowed.",
            pytrace=False,
        )
    if not (parsed.database or "").endswith(TEST_DATABASE_SUFFIX):
        pytest.fail(
            f"Refusing to run: database {parsed.database!r} does not end in "
            f"{TEST_DATABASE_SUFFIX!r}.",
            pytrace=False,
        )
    return url


@pytest.fixture(scope="session")
def test_engine() -> Iterator[Engine]:
    """Engine connected to the local test database."""
    engine = create_database_engine(local_test_database_url())
    yield engine
    engine.dispose()


@pytest.fixture(scope="module")
def alembic_config() -> Config:
    """Alembic configuration from the project's alembic.ini (one per test module)."""
    return Config(str(ALEMBIC_INI))


@pytest.fixture
def empty_database(test_engine: Engine) -> Engine:
    """The test database, checked to hold no tables before the test starts."""
    tables = inspect(test_engine).get_table_names()
    assert tables == [], f"The test database is not empty: {tables}"
    return test_engine
