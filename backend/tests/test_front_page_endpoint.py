"""GET /front-page against the test database.

Contract: docs/api/contrato-indicadores.md. All the data is made up. "Case n"
is the row n of the 15 cases validated by Pablo on 2026-12-28; those that only
need the rule are in test_analytics_front_page.py. The cases of the questions
are those validated on 2027-01-01, and their rule is tested in
test_analytics_questions.py.
"""

from collections.abc import Iterator
from datetime import UTC, datetime
from decimal import Decimal
from typing import Any

import pytest
from conftest import local_test_database_url
from contract_helpers import API_DOCS, DOCS, load, table
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event
from stored_helpers import Values, history, ingest

from observatorio.analytics.series import Frequency
from observatorio.api import front_page
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.front_page_models import FrontPageResponse
from observatorio.api.main import create_app
from observatorio.api.phrases import ANSWERS, QUESTIONS
from observatorio.storage import database
from observatorio.storage.database import DATABASE_URL_VARIABLE

URL = "/front-page"
UNAVAILABLE = {"detail": "Los datos no están disponibles en este momento."}
# Nothing listens on port 1.
DATABASE_DOWN = "postgresql+psycopg://reader:s3cret@127.0.0.1:1/private_db"
BY_ID: dict[str, Definition] = {d.id: d for d in DEFINITIONS}
MAIN = [d for d in DEFINITIONS if d.breakdown_of is None]
LOADED = datetime(2026, 12, 23, 11, 0, tzinfo=UTC)
YESTERDAY = datetime(2026, 12, 27, 11, 0, tzinfo=UTC)
TODAY = datetime(2026, 12, 28, 11, 0, tzinfo=UTC)


@pytest.fixture
def client(
    clean_engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> Iterator[TestClient]:
    """An unexpected error is raised in the test, not answered with a 500."""
    monkeypatch.setenv(DATABASE_URL_VARIABLE, local_test_database_url())
    with TestClient(create_app()) as started:
        yield started


def publish(
    engine: Engine, indicator: str, at: datetime, count: int, **changed: str | None
) -> None:
    """The level and its published changes, with that many periods.

    changed gives other values: last="105" is that of the last period of the
    level and first="90", that of the first.
    """
    definition = BY_ID[indicator]
    for code in definition.series_codes:
        values = history(definition, count)
        if code == definition.series_code:
            for place, value in changed.items():
                values[list(values)[{"first": 0, "last": -1}[place]]] = value
        ingest(engine, definition, values, at, code)


@pytest.fixture
def loaded(clean_engine: Engine) -> Engine:
    """The 18 indicators, all captured on the same day."""
    for definition in DEFINITIONS:
        publish(clean_engine, definition.id, LOADED, 30)
    return clean_engine


def ask(client: TestClient) -> dict[str, Any]:
    response = client.get(URL)
    assert response.status_code == 200
    body: dict[str, Any] = response.json()
    return body


def lead(client: TestClient) -> str:
    return str(ask(client)["lead"]["id"])


def updates(client: TestClient) -> dict[str, str]:
    return {u["id"]: u["first_captured_on"] for u in ask(client)["latest_updates"]}


# --- The cases ---


def test_cases_1_and_2_the_newest_period_opens(
    client: TestClient, loaded: Engine
) -> None:
    publish(loaded, "gdp", YESTERDAY, 31)
    assert lead(client) == "gdp"

    publish(loaded, "household-debt", TODAY, 31)
    assert lead(client) == "household-debt"
    assert list(updates(client).items())[:2] == [
        ("household-debt", "2026-12-28"),
        ("gdp", "2026-12-27"),
    ]


def test_case_3_unemployment_goes_before_industrial_production(
    client: TestClient, loaded: Engine
) -> None:
    publish(loaded, "industrial-production", TODAY, 31, last="500")
    publish(loaded, "unemployment-rate", TODAY, 31)

    assert lead(client) == "unemployment-rate"


@pytest.mark.parametrize(
    "indicator", ["gdp", "household-debt", "home-sales", "inflation"]
)
def test_case_7_a_revision_does_not_count(
    client: TestClient, loaded: Engine, indicator: str
) -> None:
    publish(loaded, "consumer-confidence", YESTERDAY, 31)
    # Both an old period and the last one.
    publish(loaded, indicator, TODAY, 30, first="99", last="105")

    assert lead(client) == "consumer-confidence"
    assert set(updates(client).values()) == {"2026-12-27", "2026-12-23"}


def test_case_8_a_new_period_without_data_does_not_open(
    client: TestClient, loaded: Engine
) -> None:
    publish(loaded, "consumer-confidence", YESTERDAY, 31)
    publish(loaded, "gdp", TODAY, 31, last=None)

    assert lead(client) == "consumer-confidence"
    assert "gdp" not in updates(client)


def test_a_period_filled_later_keeps_its_first_day(
    client: TestClient, loaded: Engine
) -> None:
    """Accepted case of 4.1: it may never open."""
    publish(loaded, "gdp", YESTERDAY, 31, last=None)
    publish(loaded, "gdp", TODAY, 31)

    assert updates(client)["gdp"] == "2026-12-27"


def test_case_9_two_late_periods_count_as_the_last(
    client: TestClient, loaded: Engine
) -> None:
    publish(loaded, "gdp", TODAY, 32)

    body = ask(client)

    # The period number 32 since 2018-Q1.
    assert body["lead"]["id"] == "gdp"
    assert body["lead"]["headline"].endswith("en el cuarto trimestre de 2025")
    assert [u["id"] for u in body["latest_updates"]].count("gdp") == 1


def test_case_10_a_breakdown_of_unemployment_does_not_open(
    client: TestClient, loaded: Engine
) -> None:
    before = ask(client)
    publish(loaded, "unemployment-rate-women", TODAY, 31, last="500")

    assert ask(client) == before


def test_case_11_the_day_is_that_of_madrid(client: TestClient, loaded: Engine) -> None:
    # 23:30 and 00:30 in Madrid: the same day in UTC.
    publish(loaded, "gdp", datetime(2026, 12, 27, 22, 30, tzinfo=UTC), 31)
    publish(loaded, "home-sales", datetime(2026, 12, 27, 23, 30, tzinfo=UTC), 31)

    assert lead(client) == "home-sales"
    assert list(updates(client).items())[:2] == [
        ("home-sales", "2026-12-28"),
        ("gdp", "2026-12-27"),
    ]


@pytest.mark.parametrize("missing", MAIN, ids=lambda d: d.id)
def test_case_12_the_others_are_shown_if_one_is_missing(
    client: TestClient,
    clean_engine: Engine,
    caplog: pytest.LogCaptureFixture,
    missing: Definition,
) -> None:
    chosen = [d for d in MAIN if d.source == missing.source][:2]
    for definition in {d.id: d for d in (*chosen, missing, BY_ID["gdp"])}.values():
        if definition is not missing:
            publish(clean_engine, definition.id, LOADED, 30)
    if missing.id == "gdp":
        publish(clean_engine, "inflation", LOADED, 30)

    body = ask(client)

    shown = {item["id"] for item in (*body["unusual"], *body["latest_updates"])}
    assert body["lead"] is not None
    assert missing.id not in shown
    assert f"Front page without {missing.id}: series" in caplog.text


def test_case_12_a_published_change_never_loaded(
    client: TestClient, loaded: Engine
) -> None:
    """The same reason why /indicators/gdp answers 503."""
    with loaded.begin() as connection:
        connection.exec_driver_sql(
            "UPDATE series SET last_fetched_at = NULL WHERE source_code LIKE %s",
            ("namq_10_gdp%PCH_SM%",),
        )

    assert client.get("/indicators/gdp").status_code == 503
    assert "gdp" not in updates(client)


def test_case_12_a_change_that_is_not_defined(
    client: TestClient, loaded: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    publish(loaded, "home-sales", TODAY, 31, first="0")

    assert lead(client) != "home-sales"
    assert "Front page without home-sales: Percent change" in caplog.text


def test_an_unexpected_error_is_not_hidden(
    client: TestClient, loaded: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*_: object) -> None:
        raise ValueError("a defect")

    monkeypatch.setattr(front_page, "checked_history", fail)

    with pytest.raises(ValueError, match="a defect"):
        client.get(URL)
    # What a visitor gets.
    outside = TestClient(client.app, raise_server_exceptions=False)
    assert outside.get(URL).status_code == 500


@pytest.mark.parametrize("url", [DATABASE_DOWN, None], ids=["down", "no-database"])
def test_case_13_without_database_it_is_503(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture, url: str | None
) -> None:
    if url is None:
        monkeypatch.delenv(DATABASE_URL_VARIABLE, raising=False)
    else:
        monkeypatch.setenv(DATABASE_URL_VARIABLE, url)
    monkeypatch.setattr(database, "CONNECT_TIMEOUT_SECONDS", 2)

    with TestClient(create_app()) as started:
        response = started.get(URL)

    assert (response.status_code, response.json()) == (503, UNAVAILABLE)
    assert "Front page not available" in caplog.text
    for secret in ("s3cret", "reader", "private_db"):
        assert secret not in caplog.text


def test_no_indicator_can_be_calculated(client: TestClient) -> None:
    response = client.get(URL)

    assert (response.status_code, response.json()) == (503, UNAVAILABLE)


def test_no_indicator_has_data_in_its_last_period(
    client: TestClient, clean_engine: Engine
) -> None:
    for indicator in ("inflation", "home-sales"):
        publish(clean_engine, indicator, LOADED, 30, last=None)

    body = ask(client)
    assert [q.pop("year_before")["period"] for q in body["questions"]] == [
        "2024-06",
        "2024-06",
    ]
    assert body == {
        "lead": None,
        "unusual": [],
        "latest_updates": [],
        "questions": [
            {
                "id": "inflation",
                "question": "¿Hay más inflación?",
                "answer": "Sin dato",
            },
            {
                "id": "home-sales",
                "question": "¿Se venden más casas?",
                "answer": "Sin dato",
            },
        ],
    }


def test_cases_14_and_15_only_two_with_a_percentile(
    client: TestClient, clean_engine: Engine
) -> None:
    publish(clean_engine, "inflation", TODAY, 30)
    publish(clean_engine, "home-sales", LOADED, 30)
    publish(clean_engine, "ten-year-bond-yield", LOADED, 30)
    # Twelve months: no change against a year before.
    publish(clean_engine, "doubtful-loans-ratio", LOADED, 12)

    body = ask(client)

    assert {u["id"] for u in body["unusual"]} == {"home-sales", "ten-year-bond-yield"}
    assert body["latest_updates"][-1]["id"] == "doubtful-loans-ratio"


# --- The level and its published change ---


def test_the_level_gives_the_day_and_may_come_before_its_change(
    client: TestClient, loaded: Engine
) -> None:
    gdp = BY_ID["gdp"]
    ingest(loaded, gdp, history(gdp, 31), YESTERDAY)

    body = ask(client)
    assert body["lead"] == {
        "id": "gdp",
        "headline": "PIB: 101 millones de euros, tercer trimestre de 2025",
        "change": "quarterly_change",
    }
    assert client.get("/indicators/gdp").json()["quarterly_change"]["value"] is None

    # The changes arrive one day later: the day is still that of the level.
    for code in gdp.series_codes[1:]:
        ingest(loaded, gdp, history(gdp, 31), TODAY, code)

    body = ask(client)
    assert body["latest_updates"][0] == {
        "id": "gdp",
        "headline": "El PIB crece un 101,0 % en el tercer trimestre de 2025",
        "first_captured_on": "2026-12-27",
    }


# --- The answer ---


def test_changes_are_those_of_the_indicator(client: TestClient, loaded: Engine) -> None:
    """The figures behind the texts are the ones that the screen asks for."""
    body = ask(client)

    assert len(body["unusual"]) == 3
    assert len(body["latest_updates"]) == 5
    assert body["latest_updates"][0]["id"] == body["lead"]["id"]
    assert body["latest_updates"][0]["headline"] == body["lead"]["headline"]
    assert body["lead"]["id"] not in {u["id"] for u in body["unusual"]}
    for item in (body["lead"], *body["unusual"]):
        change = client.get(f"/indicators/{item['id']}").json()[item["change"]]
        assert change["value"] is not None
        share = f"{change['percentile']:.1f}".replace(".", ",")
        phrase = item.get("phrase", "Ninguna")
        assert f"{share} %" in phrase or phrase.startswith("Ninguna")


def test_the_whole_answer_comes_from_one_snapshot(
    client: TestClient, loaded: Engine
) -> None:
    before = ask(client)
    engine: Engine = client.app.state.engine  # type: ignore[attr-defined]
    statements = []

    def ingest_after_first_query(*args: object) -> None:
        statements.append(str(args[2]))
        if "FROM series" in str(args[2]):
            publish(loaded, "gdp", TODAY, 31)
            publish(loaded, "home-sales", TODAY, 31)

    event.listen(engine, "after_cursor_execute", ingest_after_first_query)
    during = ask(client)
    event.remove(engine, "after_cursor_execute", ingest_after_first_query)

    assert during == before
    assert len([s for s in statements if "FROM" in s]) == 2
    assert lead(client) == "gdp"


def store_example(engine: Engine) -> None:
    """What the example of the contract is made from."""
    for indicator, start, count, last, at in (
        ("inflation", "2000-01", 323, ("2.9", "2.5"), TODAY),
        ("home-sales", "2007-01", 238, ("52000", "41000"), YESTERDAY),
        ("ten-year-bond-yield", "2000-01", 323, ("3.10", "3.24"), LOADED),
    ):
        definition = BY_ID[indicator]
        scale = Decimal(500) if indicator == "home-sales" else Decimal("0.03")
        values: Values = {
            period: str(int(value or 0) * scale)
            for period, value in history(definition, count, start).items()
        }
        values.update(zip(list(values)[-2:], last, strict=True))
        ingest(engine, definition, values, at)


def test_example_of_the_contract(client: TestClient, clean_engine: Engine) -> None:
    store_example(clean_engine)

    document = load("front-page.fictitious.json")

    FrontPageResponse.model_validate_json(client.get(URL).text)
    assert ask(client) == document


# --- The questions (4.7) ---


def questions(client: TestClient) -> dict[str, dict[str, Any]]:
    return {q["id"]: q for q in ask(client)["questions"]}


def test_questions_and_answers_are_those_of_the_specification() -> None:
    screens = (DOCS / "diseno" / "especificacion-pantallas.md").read_text(
        encoding="utf-8"
    )
    names = {d.texts.name: d.id for d in MAIN}

    assert [[names[row[1]], row[0]] for row in table(screens, "Pregunta")] == [
        [indicator, question] for indicator, question in QUESTIONS.items()
    ]
    section = screens.partition("### 4.7 ")[2].partition("\n## ")[0]
    for answer in ANSWERS.values():
        assert f"«{answer}»" in section


@pytest.mark.parametrize("missing", [None, *QUESTIONS])
def test_questions_case_9_the_others_are_asked_in_order(
    client: TestClient,
    clean_engine: Engine,
    caplog: pytest.LogCaptureFixture,
    missing: str | None,
) -> None:
    for indicator in reversed(list(QUESTIONS)):
        if indicator != missing:
            publish(clean_engine, indicator, LOADED, 30)

    asked = [q["id"] for q in ask(client)["questions"]]

    assert asked == [i for i in QUESTIONS if i != missing]
    assert (f"Front page without {missing}: series" in caplog.text) is (
        missing is not None
    )


@pytest.mark.parametrize(
    ("published", "answer"),
    [
        pytest.param("0.04", "No, sigue igual", id="case 1"),
        pytest.param("0.1", "Sí", id="case 2, up"),
        pytest.param("-0.1", "No", id="case 2, down"),
        pytest.param(None, "Sin dato", id="no data"),
    ],
)
def test_gdp_looks_at_the_published_change(
    client: TestClient, clean_engine: Engine, published: str | None, answer: str
) -> None:
    """The levels go up and down by more: they are not used."""
    gdp = BY_ID["gdp"]
    publish(clean_engine, "gdp", LOADED, 30)
    assert gdp.yearly_change is not None
    changes = history(gdp, 30)
    periods = list(changes)
    changes |= {periods[-5]: "2.44", periods[-1]: published}
    code = gdp.series_codes[2]
    ingest(clean_engine, gdp, changes, LOADED, code)

    assert questions(client)["gdp"] == {
        "id": "gdp",
        "question": "¿Crece la economía?",
        "answer": answer,
        "year_before": {"period": periods[-5], "value": 2.4},
    }


def test_gdp_needs_no_figure_of_the_year_before(
    client: TestClient, clean_engine: Engine
) -> None:
    gdp = BY_ID["gdp"]
    publish(clean_engine, "gdp", LOADED, 30)
    changes = history(gdp, 30)
    periods = list(changes)
    changes[periods[-5]] = None
    ingest(clean_engine, gdp, changes, LOADED, gdp.series_codes[2])

    found = questions(client)["gdp"]

    assert found["answer"] == "Sí"
    assert found["year_before"] == {"period": periods[-5], "value": None}


@pytest.mark.parametrize(
    ("indicator", "before", "now", "answer"),
    [
        pytest.param("consumer-confidence", "-1.1", "-1.1", "Igual", id="case 3"),
        pytest.param("unemployment-rate", "104", "104.04", "Igual", id="case 6"),
        pytest.param("household-debt", None, "100", "Sin dato", id="case 7"),
        pytest.param("household-debt", "100", None, "Sin dato", id="case 8"),
        pytest.param("household-debt", "110", "100", "No", id="down"),
        pytest.param("inflation", "-1.1", "-0.1", "Sí", id="negative inflation"),
    ],
)
def test_the_level_against_a_year_before(
    client: TestClient,
    clean_engine: Engine,
    indicator: str,
    before: str | None,
    now: str | None,
    answer: str,
) -> None:
    definition = BY_ID[indicator]
    values = history(definition, 30)
    periods = list(values)
    year = 12 // definition.frequency.months
    values |= {periods[-1 - year]: before, periods[-1]: now}
    if indicator == "inflation":
        # Between both, so that the position moves.
        values |= dict.fromkeys(periods[:5], "-0.5")
    ingest(clean_engine, definition, values, LOADED)

    found = questions(client)[indicator]

    assert found["answer"] == answer
    assert found["year_before"] == {
        "period": periods[-1 - year],
        "value": None if before is None else float(before),
    }


def test_case_10_home_sales_compares_months_and_not_averages(
    client: TestClient, clean_engine: Engine
) -> None:
    sales = BY_ID["home-sales"]
    # The last year sold much more, except for its last month.
    values: Values = {
        period: "100" if i < 24 else "900"
        for i, period in enumerate(history(sales, 36))
    }
    periods = list(values)
    values |= {periods[-13]: "500", periods[-1]: "50"}
    ingest(clean_engine, sales, values, LOADED)

    assert questions(client)["home-sales"] == {
        "id": "home-sales",
        "question": "¿Se venden más casas?",
        "answer": "No",
        "year_before": {"period": periods[-13], "value": 500},
    }


def test_every_field_of_the_questions_is_in_the_contract() -> None:
    contract = (API_DOCS / "contrato-indicadores.md").read_text(encoding="utf-8")
    section = contract.partition("## Respuesta de `GET /front-page`")[2]
    section = section.partition("\n## ")[0]
    for field in ("id", "question", "answer", "year_before"):
        assert f"| `questions[].{field}`" in section, field


def test_questions_example_of_the_contract(
    client: TestClient, clean_engine: Engine
) -> None:
    store_questions_example(clean_engine)

    document = load("front-page-questions.fictitious.json")

    assert [q["id"] for q in document["questions"]] == list(QUESTIONS)
    assert {q["answer"] for q in document["questions"]} == (
        set(ANSWERS.values()) - {"No, sigue igual", "Sin dato"}
    )
    assert ask(client) == document


def store_questions_example(engine: Engine) -> None:
    """Every indicator with a question, a year before and now."""
    for indicator, scale, before, now in (
        ("gdp", "0.02", "2.1", "1.8"),
        ("unemployment-rate", "0.2", "20.3", "20.4"),
        ("inflation", "0.03", "2.2", "3.4"),
        ("home-sales", "500", "55000", "51000"),
        ("household-debt", "0.5", "52.9", "50.1"),
        ("consumer-confidence", "0.1", "9.9", "9.9"),
    ):
        definition = BY_ID[indicator]
        monthly = definition.frequency is Frequency.MONTHLY
        start, count = ("2007-01", 238) if monthly else ("2000-Q1", 107)
        for code in definition.series_codes:
            values: Values = {
                period: str(Decimal(value or 0) * Decimal(scale))
                for period, value in history(definition, count, start).items()
            }
            if indicator == "gdp" and code == definition.series_code:
                values = history(definition, count, start)
            else:
                periods = list(values)
                year = 12 // definition.frequency.months
                values |= {periods[-1 - year]: before, periods[-1]: now}
            ingest(engine, definition, values, LOADED, code)


# --- Requests ---


def test_final_slash_is_the_same_page(client: TestClient, loaded: Engine) -> None:
    response = client.get(f"{URL}/", follow_redirects=False)

    assert response.status_code == 200
    assert response.json() == ask(client)


@pytest.mark.parametrize("query", ["?from=2008-07", "?x", "?="])
def test_parameters_are_refused(client: TestClient, query: str) -> None:
    response = client.get(f"{URL}{query}")

    assert (response.status_code, response.json()) == (
        422,
        {"detail": "Parámetro desconocido."},
    )


@pytest.mark.parametrize("path", [URL, f"{URL}/"])
@pytest.mark.parametrize("method", ["POST", "PUT", "DELETE", "HEAD", "OPTIONS"])
def test_only_get(client: TestClient, method: str, path: str) -> None:
    response = client.request(method, path)

    assert response.status_code == 405
    assert response.headers["allow"] == "GET"
    if method != "HEAD":
        assert response.json() == {"detail": "Operación no permitida."}


def test_openapi_describes_it(client: TestClient) -> None:
    operation = client.get("/openapi.json").json()["paths"][URL]

    assert list(operation) == ["get"]
    assert "parameters" not in operation["get"]
    assert set(operation["get"]["responses"]) == {"200", "422", "503"}
