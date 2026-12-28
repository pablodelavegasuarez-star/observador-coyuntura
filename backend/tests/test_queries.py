"""Reading a stored series through the read-only engine of the API."""

from collections.abc import Iterator
from dataclasses import replace
from datetime import UTC, date, datetime
from decimal import Decimal

import pytest
from conftest import local_test_database_url
from psycopg.errors import ReadOnlySqlTransaction
from sqlalchemy import Engine, event, text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from observatorio.storage.database import create_read_only_engine
from observatorio.storage.queries import (
    CapturedSeries,
    StoredSeries,
    read_captured_series,
    read_series,
)
from observatorio.storage.repository import (
    ObservationData,
    get_or_create_series,
    sync_observations,
)

# Fictitious series and values.
CODE = "TEST.M.SERIES"
OTHER = "TEST.M.CHANGES"
UPDATED = datetime(2026, 1, 14, 10, 0, tzinfo=UTC)
FETCHED = datetime(2026, 1, 15, 10, 0, tzinfo=UTC)
NEXT = datetime(2026, 3, 15, 10, 0, tzinfo=UTC)
JAN = ObservationData(date(2025, 1, 1), Decimal("10.5"), None)
FEB = ObservationData(date(2025, 2, 1), None, "c")


def store(
    engine: Engine, observations: list[ObservationData], code: str = CODE
) -> None:
    with Session(engine) as session, session.begin():
        series = get_or_create_series(session, "eurostat", code, "M")
        series.source_updated_at = UPDATED
        series.last_fetched_at = FETCHED
        sync_observations(session, series, observations, FETCHED)


@pytest.fixture
def read_only_engine(clean_engine: Engine) -> Iterator[Engine]:
    engine = create_read_only_engine(local_test_database_url())
    yield engine
    engine.dispose()


def test_series_is_read_in_order(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    store(clean_engine, [FEB, JAN])

    assert read_series(read_only_engine, "eurostat", [CODE]) == {
        CODE: StoredSeries(UPDATED, FETCHED, (JAN, FEB))
    }


def test_several_series_are_not_mixed_up(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    store(clean_engine, [JAN, FEB])
    store(clean_engine, [JAN], OTHER)
    store(clean_engine, [FEB], "TEST.M.NOT_ASKED_FOR")

    assert read_series(read_only_engine, "eurostat", [CODE, OTHER]) == {
        CODE: StoredSeries(UPDATED, FETCHED, (JAN, FEB)),
        OTHER: StoredSeries(UPDATED, FETCHED, (JAN,)),
    }


def test_series_without_observations(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    store(clean_engine, [])

    assert read_series(read_only_engine, "eurostat", [CODE]) == {
        CODE: StoredSeries(UPDATED, FETCHED, ())
    }


def test_unknown_series_is_left_out(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    store(clean_engine, [JAN])

    assert read_series(read_only_engine, "eurostat", [OTHER]) == {}
    assert list(read_series(read_only_engine, "eurostat", [CODE, OTHER])) == [CODE]
    assert read_series(read_only_engine, "ine", [CODE]) == {}


def test_series_of_several_sources_with_their_first_capture(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    """The same code in two sources is two series."""
    later = datetime(2026, 2, 15, 10, 0, tzinfo=UTC)
    revised = ObservationData(FEB.period, Decimal("10.7"), None)
    for source, runs in (
        # The second period comes later, and then it is revised.
        ("eurostat", [([JAN], FETCHED), ([JAN, FEB], later), ([JAN, revised], NEXT)]),
        # Only the first period is revised.
        ("ine", [([JAN, FEB], FETCHED), ([replace(JAN, flag="p"), FEB], NEXT)]),
        ("bde", [([], FETCHED)]),
    ):
        for observations, at in runs:
            with Session(clean_engine) as session, session.begin():
                series = get_or_create_series(session, source, CODE, "M")
                sync_observations(session, series, observations, at)

    keys = [("eurostat", CODE), ("ine", CODE), ("bde", CODE), ("bde", OTHER)]

    assert read_captured_series(read_only_engine, keys) == {
        ("eurostat", CODE): CapturedSeries(
            StoredSeries(None, None, (JAN, revised)), later
        ),
        ("ine", CODE): CapturedSeries(
            StoredSeries(None, None, (replace(JAN, flag="p"), FEB)), FETCHED
        ),
        ("bde", CODE): CapturedSeries(StoredSeries(None, None, ()), None),
    }


def test_ingestion_between_the_two_queries_is_not_mixed_in(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    """The level and its published change always belong to the same moment."""
    codes = [CODE, OTHER]
    for code in codes:
        store(clean_engine, [JAN], code)

    def ingest_after_first_query(*args: object) -> None:
        if "FROM series" in str(args[2]):
            for code in codes:
                store(clean_engine, [JAN, FEB], code)

    event.listen(read_only_engine, "after_cursor_execute", ingest_after_first_query)
    during = read_series(read_only_engine, "eurostat", codes)
    event.remove(read_only_engine, "after_cursor_execute", ingest_after_first_query)
    after = read_series(read_only_engine, "eurostat", codes)

    assert [during[code].observations for code in codes] == [(JAN,), (JAN,)]
    assert [after[code].observations for code in codes] == [(JAN, FEB), (JAN, FEB)]


def test_writing_is_refused(clean_engine: Engine, read_only_engine: Engine) -> None:
    with (
        read_only_engine.begin() as connection,
        pytest.raises(DBAPIError) as error,
    ):
        connection.execute(text("DELETE FROM series"))

    # By code, not by text: the server may answer in another language.
    assert isinstance(error.value.orig, ReadOnlySqlTransaction)


def test_waits_are_bounded(read_only_engine: Engine) -> None:
    limits: list[object] = []

    @event.listens_for(read_only_engine, "do_connect")
    def record(
        dialect: object, record: object, args: object, params: dict[str, object]
    ) -> None:
        limits.append(params["connect_timeout"])

    with read_only_engine.connect() as connection:
        assert connection.scalar(text("SHOW statement_timeout")) == "5s"
        assert connection.scalar(text("SHOW timezone")) == "UTC"
    assert limits == [10]


def test_connection_cut_by_the_server_is_replaced(
    clean_engine: Engine, read_only_engine: Engine
) -> None:
    store(clean_engine, [JAN])
    with read_only_engine.connect() as connection:
        pid = connection.scalar(text("SELECT pg_backend_pid()"))
    # What Neon does when it suspends: the pooled connection is now dead.
    with clean_engine.connect() as connection:
        connection.execute(text("SELECT pg_terminate_backend(:pid)"), {"pid": pid})

    assert CODE in read_series(read_only_engine, "eurostat", [CODE])
