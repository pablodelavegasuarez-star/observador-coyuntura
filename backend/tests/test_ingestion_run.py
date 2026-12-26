"""Whole ingestion runs over real catalogue entries, with fixtures instead of network.

Most runs use the four unemployment series of the catalogue, which have a cut
fixture each; the quarterly run uses the GDP level series, and the last runs
mix Eurostat, the INE (home sales, ETDP1826) and the Banco de España (bond).
"""

import http.client
import io
import logging
import urllib.request
from collections.abc import Callable
from datetime import UTC, date, datetime, timedelta, timezone
from decimal import Decimal
from email.message import Message
from typing import Any

import bde_fixtures
import ine_fixtures
import pytest
from eurostat_fixtures import (
    catalogue_entry_by_code,
    dump,
    eurostat_catalogue,
    load_fixture,
    read_fixture,
    recent_fixture_name,
)
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from observatorio.ingestion import bde, ine
from observatorio.ingestion.__main__ import exit_code
from observatorio.ingestion.catalogue import CatalogueEntry
from observatorio.ingestion.eurostat import build_url
from observatorio.ingestion.retry import with_retries
from observatorio.ingestion.runner import run_ingestion
from observatorio.ingestion.sources import DownloadError, download
from observatorio.storage.models import Observation, Series

CATALOGUE = [entry for entry in eurostat_catalogue() if entry.dataset == "une_rt_m"]
HEADLINE, MEN, WOMEN, YOUTH = CATALOGUE
GDP = catalogue_entry_by_code("namq_10_gdp.Q.CLV20_MEUR.SCA.B1GQ.ES")
FIRST_RUN = datetime(2026, 12, 14, 9, 0, tzinfo=UTC)
SECOND_RUN = datetime(2026, 12, 15, 9, 0, tzinfo=UTC)


def _fixtures(**overrides: bytes | Exception) -> Callable[[str], bytes]:
    """Fake download: the cut fixture of each series, unless overridden.

    Overrides are keyed by "headline", "men", "women" or "youth".
    """
    names = {"headline": HEADLINE, "men": MEN, "women": WOMEN, "youth": YOUTH}
    responses: dict[str, bytes | Exception] = {
        build_url(entry): read_fixture(recent_fixture_name(entry))
        for entry in CATALOGUE
    }
    for name, response in overrides.items():
        responses[build_url(names[name])] = response

    def fetch(url: str) -> bytes:
        response = responses[url]
        if isinstance(response, Exception):
            raise response
        return response

    return fetch


def _clock(moment: datetime) -> Callable[[], datetime]:
    return lambda: moment


def _rows(engine: Engine, entry: CatalogueEntry) -> int:
    with Session(engine) as session:
        return (
            session.scalar(
                select(func.count())
                .select_from(Observation)
                .join(Series)
                .where(Series.source_code == entry.source_code)
            )
            or 0
        )


def test_first_run_stores_the_four_series(clean_engine: Engine) -> None:
    outcomes = run_ingestion(clean_engine, CATALOGUE, _fixtures(), _clock(FIRST_RUN))

    assert exit_code(outcomes) == 0
    assert [o.result.inserted for o in outcomes if o.result] == [22, 22, 22, 22]
    with Session(clean_engine) as session:
        headline = session.scalars(
            select(Series).where(Series.source_code == HEADLINE.source_code)
        ).one()
        assert headline.source_updated_at == datetime(2026, 12, 2, 10, 0, tzinfo=UTC)
        assert headline.last_fetched_at == FIRST_RUN


def test_second_run_changes_nothing(clean_engine: Engine) -> None:
    run_ingestion(clean_engine, CATALOGUE, _fixtures(), _clock(FIRST_RUN))
    outcomes = run_ingestion(clean_engine, CATALOGUE, _fixtures(), _clock(SECOND_RUN))

    for outcome in outcomes:
        assert outcome.result is not None
        assert (outcome.result.inserted, outcome.result.revised) == (0, 0)
        assert outcome.result.deleted_periods == []


def test_failed_series_stores_nothing_and_others_go_on(
    clean_engine: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    broken = load_fixture(recent_fixture_name(WOMEN))
    broken["dimension"]["time"]["category"]["index"]["2025M01"] = broken["dimension"][
        "time"
    ]["category"]["index"].pop("2025-01")
    fetch = _fixtures(men=DownloadError("timed out"), women=dump(broken))

    with caplog.at_level(logging.ERROR):
        outcomes = run_ingestion(clean_engine, CATALOGUE, fetch, _clock(FIRST_RUN))

    assert exit_code(outcomes) == 1
    assert [o.error is None for o in outcomes] == [True, False, False, True]
    assert (_rows(clean_engine, HEADLINE), _rows(clean_engine, YOUTH)) == (22, 22)
    assert (_rows(clean_engine, MEN), _rows(clean_engine, WOMEN)) == (0, 0)
    assert "timed out" in caplog.text
    assert "2025M01" in caplog.text


def test_response_cut_in_every_attempt_only_fails_its_series(
    clean_engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    # The real download() with retries: only the network and the waits are fake.
    answers = _fixtures()
    requested: list[str] = []
    pauses: list[float] = []

    class Answer(io.BytesIO):
        headers = Message()

    class CutAnswer(Answer):
        def read(self, size: int | None = -1, /) -> bytes:
            raise http.client.IncompleteRead(b"{", 1000)

    def urlopen(request: urllib.request.Request, timeout: float) -> Answer:
        requested.append(request.full_url)
        if request.full_url == build_url(MEN):
            return CutAnswer()
        return Answer(answers(request.full_url))

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    fetch = with_retries(download, sleep=pauses.append, clock=lambda: 0.0)
    outcomes = run_ingestion(clean_engine, CATALOGUE, fetch, _clock(FIRST_RUN))

    assert exit_code(outcomes) == 1
    assert [o.error is None for o in outcomes] == [True, False, True, True]
    assert [_rows(clean_engine, entry) for entry in CATALOGUE] == [22, 0, 22, 22]
    assert requested.count(build_url(MEN)) == 3
    assert len(requested) == 6
    assert pauses == [5, 20]


def test_disappeared_period_is_deleted_and_logged(
    clean_engine: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    run_ingestion(clean_engine, CATALOGUE, _fixtures(), _clock(FIRST_RUN))
    shorter = load_fixture(recent_fixture_name(HEADLINE))
    del shorter["value"]["0"]  # 2025-01 no longer published

    with caplog.at_level(logging.WARNING):
        outcomes = run_ingestion(
            clean_engine,
            CATALOGUE,
            _fixtures(headline=dump(shorter)),
            _clock(SECOND_RUN),
        )

    assert outcomes[0].result is not None
    assert outcomes[0].result.deleted_periods == [date(2025, 1, 1)]
    assert _rows(clean_engine, HEADLINE) == 21
    assert "period 2025-01-01 deleted" in caplog.text


def test_invalid_response_never_deletes_stored_history(clean_engine: Engine) -> None:
    run_ingestion(clean_engine, CATALOGUE, _fixtures(), _clock(FIRST_RUN))
    # The real "no data" answer of Eurostat: nothing in it, so nothing to keep.
    empty = read_fixture("une_rt_m_unknown_unit.json")

    outcomes = run_ingestion(
        clean_engine, CATALOGUE, _fixtures(headline=empty), _clock(SECOND_RUN)
    )

    assert outcomes[0].error is not None
    assert _rows(clean_engine, HEADLINE) == 22


def test_full_history_is_stored(clean_engine: Engine) -> None:
    full = read_fixture("une_rt_m_TOTAL_T_full.json")
    run_ingestion(clean_engine, [HEADLINE], _fixtures(headline=full), _clock(FIRST_RUN))

    with Session(clean_engine) as session:
        flagged: Any = session.execute(
            select(Observation.period, Observation.source_flag).where(
                Observation.source_flag.is_not(None)
            )
        ).all()
    assert _rows(clean_engine, HEADLINE) == 487
    assert [tuple(row) for row in flagged] == [(date(1995, 12, 1), "d")]


def test_quarterly_series_is_stored_and_a_second_run_changes_nothing(
    clean_engine: Engine,
) -> None:
    full = read_fixture("namq_10_gdp_CLV20_MEUR_full.json")

    def fetch(url: str) -> bytes:
        assert url == build_url(GDP)
        return full

    first = run_ingestion(clean_engine, [GDP], fetch, _clock(FIRST_RUN))
    second = run_ingestion(clean_engine, [GDP], fetch, _clock(SECOND_RUN))

    assert exit_code(first) == exit_code(second) == 0
    assert first[0].result is not None and first[0].result.inserted == 127
    assert second[0].result is not None
    assert (second[0].result.inserted, second[0].result.revised) == (0, 0)
    assert second[0].result.deleted_periods == []
    with Session(clean_engine) as session:
        series = session.scalars(select(Series)).one()
        periods = session.scalars(
            select(Observation.period).order_by(Observation.period)
        ).all()
    assert series.frequency == "Q"
    assert (periods[0], periods[-1]) == (date(1995, 1, 1), date(2026, 7, 1))


def _two_sources(tables: bytes | Exception) -> Callable[[str], bytes]:
    """Fake download for HEADLINE (Eurostat) and ETDP1826 (INE, two requests)."""
    responses: dict[str, bytes | Exception] = {
        build_url(HEADLINE): read_fixture(recent_fixture_name(HEADLINE)),
        ine.data_url(HOME_SALES): ine_fixtures.read_fixture(ine_fixtures.DATA),
        ine.tables_url(HOME_SALES): tables,
    }

    def fetch(url: str) -> bytes:
        response = responses[url]
        if isinstance(response, Exception):
            raise response
        return response

    return fetch


HOME_SALES = ine_fixtures.home_sales_entry()
INE_TABLES = ine_fixtures.read_fixture(ine_fixtures.TABLES)


def test_eurostat_and_ine_series_are_stored_and_a_second_run_changes_nothing(
    clean_engine: Engine,
) -> None:
    catalogue: list[CatalogueEntry] = [HEADLINE, HOME_SALES]
    first = run_ingestion(
        clean_engine, catalogue, _two_sources(INE_TABLES), _clock(FIRST_RUN)
    )
    second = run_ingestion(
        clean_engine, catalogue, _two_sources(INE_TABLES), _clock(SECOND_RUN)
    )

    assert exit_code(first) == exit_code(second) == 0
    assert [o.result.inserted for o in first if o.result] == [22, 238]
    for outcome in second:
        assert outcome.result is not None
        assert (outcome.result.inserted, outcome.result.revised) == (0, 0)
        assert outcome.result.deleted_periods == []
    with Session(clean_engine) as session:
        series = session.scalars(
            select(Series).where(Series.source_code == "ETDP1826")
        ).one()
        flags = session.execute(
            select(Observation.period, Observation.value, Observation.source_flag)
            .where(Observation.series_id == series.id)
            .order_by(Observation.period)
        ).all()
    assert (series.source, series.frequency) == ("ine", "M")
    assert series.source_updated_at == datetime(
        2026, 12, 16, 9, 0, tzinfo=timezone(timedelta(hours=1))
    )
    assert flags[0].period == date(2007, 1, 1)
    assert [tuple(row) for row in flags[-1:]] == [
        (date(2026, 10, 1), Decimal("52172"), "Provisional")
    ]
    assert sum(1 for row in flags if row.source_flag == "Provisional") == 10


def test_failed_ine_table_request_stores_nothing_of_that_series(
    clean_engine: Engine,
) -> None:
    outcomes = run_ingestion(
        clean_engine,
        [HEADLINE, HOME_SALES],
        _two_sources(DownloadError("HTTP 500 from servicios.ine.es")),
        _clock(FIRST_RUN),
    )

    assert exit_code(outcomes) == 1
    assert [o.error is None for o in outcomes] == [True, False]
    assert (_rows(clean_engine, HEADLINE), _rows(clean_engine, HOME_SALES)) == (22, 0)


BOND = bde_fixtures.bde_entry(bde_fixtures.BOND_CODE)


def _three_sources(bond: bytes) -> Callable[[str], bytes]:
    """The two sources above plus the bond (Banco de España, one request)."""
    others = _two_sources(INE_TABLES)
    return lambda url: bond if url == bde.build_url(BOND) else others(url)


def test_three_sources_are_stored_and_a_second_run_changes_nothing(
    clean_engine: Engine,
) -> None:
    catalogue: list[CatalogueEntry] = [HEADLINE, HOME_SALES, BOND]
    fetch = _three_sources(
        bde_fixtures.read_fixture(bde_fixtures.FULL[bde_fixtures.BOND_CODE])
    )
    first = run_ingestion(clean_engine, catalogue, fetch, _clock(FIRST_RUN))
    second = run_ingestion(clean_engine, catalogue, fetch, _clock(SECOND_RUN))

    assert exit_code(first) == exit_code(second) == 0
    assert [o.result.inserted for o in first if o.result] == [22, 238, 421]
    for outcome in second:
        assert outcome.result is not None
        assert (outcome.result.inserted, outcome.result.revised) == (0, 0)
        assert outcome.result.deleted_periods == []
    with Session(clean_engine) as session:
        series = session.scalars(
            select(Series).where(Series.source_code == BOND.source_code)
        ).one()
        last = session.execute(
            select(Observation.period, Observation.value, Observation.source_flag)
            .where(Observation.series_id == series.id)
            .order_by(Observation.period.desc())
            .limit(1)
        ).one()
    assert (series.source, series.frequency) == ("bde", "M")
    # The API gives no last update date: it stays empty (V4), never replaced
    # by another date. The download date is stored as always.
    assert series.source_updated_at is None
    assert series.last_fetched_at == SECOND_RUN
    assert tuple(last) == (date(2026, 11, 1), Decimal("3.888"), None)


def test_cut_response_never_deletes_stored_history(clean_engine: Engine) -> None:
    full = bde_fixtures.read_fixture(bde_fixtures.FULL[bde_fixtures.BOND_CODE])
    cut = bde_fixtures.read_fixture(bde_fixtures.CUT)
    run_ingestion(clean_engine, [BOND], _three_sources(full), _clock(FIRST_RUN))
    outcomes = run_ingestion(
        clean_engine, [BOND], _three_sources(cut), _clock(SECOND_RUN)
    )

    assert exit_code(outcomes) == 1
    assert _rows(clean_engine, BOND) == 421
