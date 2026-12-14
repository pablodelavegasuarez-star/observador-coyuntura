"""The database itself enforces the rules of the observations table."""

from collections.abc import Iterator
from datetime import UTC, date, datetime
from decimal import Decimal

import psycopg.errors
import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from observatorio.storage.models import Observation, Series

# Fictitious values: the tests do not depend on real data.
FETCHED_AT = datetime(2026, 1, 15, 10, 0, tzinfo=UTC)


@pytest.fixture(scope="module")
def migrated_engine(test_engine: Engine, alembic_config: Config) -> Iterator[Engine]:
    """Test database with the schema at head; restored to empty afterwards."""
    config = alembic_config
    with test_engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    yield test_engine
    with test_engine.begin() as connection:
        config.attributes["connection"] = connection
        command.downgrade(config, "base")
        connection.exec_driver_sql("DROP TABLE alembic_version")


@pytest.fixture
def session(migrated_engine: Engine) -> Iterator[Session]:
    """Session inside a transaction that is rolled back after each test."""
    with migrated_engine.connect() as connection:
        transaction = connection.begin()
        with Session(bind=connection, join_transaction_mode="create_savepoint") as s:
            yield s
        transaction.rollback()


@pytest.fixture
def series(session: Session) -> Series:
    """A fictitious quarterly series."""
    item = Series(source="eurostat", source_code="TEST.Q.SERIES", frequency="Q")
    session.add(item)
    session.flush()
    return item


def _observation(series: Series, period: date, value: Decimal | None) -> Observation:
    return Observation(
        series_id=series.id, period=period, value=value, fetched_at=FETCHED_AT
    )


def test_duplicate_observation_is_rejected(session: Session, series: Series) -> None:
    session.add(_observation(series, date(2025, 7, 1), Decimal("1.5")))
    session.flush()

    session.add(_observation(series, date(2025, 7, 1), Decimal("2.0")))
    with pytest.raises(IntegrityError) as error:
        session.flush()
    assert isinstance(error.value.orig, psycopg.errors.UniqueViolation)


def test_period_not_on_first_day_is_rejected(session: Session, series: Series) -> None:
    session.add(_observation(series, date(2025, 7, 2), Decimal("1.5")))
    with pytest.raises(IntegrityError) as error:
        session.flush()
    assert isinstance(error.value.orig, psycopg.errors.CheckViolation)
    assert error.value.orig.diag.constraint_name == "ck_observations_period_first_day"


def test_missing_value_is_kept_with_its_flag(session: Session, series: Series) -> None:
    # The source published ":" (no value) with a flag: the row is still stored.
    observation = _observation(series, date(2025, 10, 1), None)
    observation.source_flag = "p"
    session.add(observation)
    session.flush()
    session.expire_all()

    stored = session.scalars(select(Observation)).one()
    assert stored.value is None
    assert stored.source_flag == "p"
