"""GET /situation against the test database.

Contract: docs/api/contrato-indicadores.md. All the data is made up. "Case n"
is the row n of the cases validated by Pablo on 2027-01-01; those that only
need the rule are in test_analytics_situation.py, and the sentences, in
test_situation_phrases.py.
"""

import json
from collections.abc import Iterator
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any

import pytest
from conftest import local_test_database_url
from contract_helpers import API_DOCS, DOCS, load, table
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event
from stored_helpers import Values, ingest

from observatorio.analytics.series import Frequency, shift_months
from observatorio.analytics.situation import Better
from observatorio.api import situation
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.main import create_app
from observatorio.api.periods import period_text
from observatorio.api.phrases import CRISIS_HEADLINES, GRADE_TEXTS
from observatorio.api.situation import JUDGED, RULES
from observatorio.api.situation_models import SituationResponse
from observatorio.storage import database
from observatorio.storage.database import DATABASE_URL_VARIABLE

URL = "/situation"
EXAMPLE = "situation.fictitious.json"
UNAVAILABLE = {"detail": "Los datos no están disponibles en este momento."}
# Nothing listens on port 1.
DATABASE_DOWN = "postgresql+psycopg://reader:s3cret@127.0.0.1:1/private_db"
LOADED = datetime(2026, 12, 28, 11, 0, tzinfo=UTC)
BY_ID: dict[str, Definition] = {d.id: d for d in DEFINITIONS}
LEFT_OUT = [
    "household-debt",
    "household-financing-growth",
    "household-saving-rate",
    "home-sales",
]
# The last period of each frequency, as on a real day: the fourth quarter has
# not finished for the monthly ones.
LAST = {Frequency.MONTHLY: date(2026, 11, 1), Frequency.QUARTERLY: date(2026, 10, 1)}


@pytest.fixture
def client(
    clean_engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> Iterator[TestClient]:
    """An unexpected error is raised in the test, not answered with a 500."""
    monkeypatch.setenv(DATABASE_URL_VARIABLE, local_test_database_url())
    with TestClient(create_app()) as started:
        yield started


def wave(definition: Definition) -> Values:
    """Ups and downs of about eight years, in a different place for each one.

    From 1999, so that the changes of 2000 exist, and always above zero.
    """
    step = definition.frequency.months
    shift = [d.id for d in DEFINITIONS].index(definition.id) * 17
    values: Values = {}
    period = date(1999, 1, 1)
    while period <= LAST[definition.frequency]:
        month = (period.year - 1999) * 12 + period.month - 1
        height = abs((month + shift) % 96 - 48)
        ripple = month // step * 7 % 11
        value = Decimal(height * 20 + ripple * 9) / 100 + 1
        values[period_text(period, definition.frequency)] = str(value)
        period = shift_months(period, step)
    return values


def store(engine: Engine, indicator: str, changed: Values | None = None) -> None:
    """All the series of the indicator; changed gives other values."""
    definition = BY_ID[indicator]
    for code in definition.series_codes:
        ingest(
            engine, definition, {**wave(definition), **(changed or {})}, LOADED, code
        )


@pytest.fixture
def loaded(clean_engine: Engine) -> Engine:
    """The 11 indicators."""
    for definition in JUDGED:
        store(clean_engine, definition.id)
    return clean_engine


def ask(client: TestClient) -> dict[str, Any]:
    response = client.get(URL)
    assert response.status_code == 200
    body: dict[str, Any] = response.json()
    return body


def one(moment: dict[str, Any], indicator: str) -> dict[str, Any]:
    found: dict[str, Any] = next(
        i for i in moment["indicators"] if i["id"] == indicator
    )
    return found


# --- The indicators ---


def test_case_11_four_main_indicators_and_the_breakdowns_are_left_out(
    client: TestClient, loaded: Engine
) -> None:
    body = ask(client)

    expected = [
        d.id for d in DEFINITIONS if d.breakdown_of is None and d.id not in LEFT_OUT
    ]
    assert len(expected) == 11
    for moment in (body, body["today"], *body["before_crises"], *body["quarters"]):
        assert [i["id"] for i in moment["indicators"]] == expected
    assert [i["id"] for i in body["not_judged"]] == LEFT_OUT


def test_rules_are_those_of_the_specification() -> None:
    specification = (DOCS / "datos" / "especificacion-cuadro.md").read_text(
        encoding="utf-8"
    )
    measures = {"Nivel": "level", "Variación anual": "yearly_change"}
    better = {
        "Más alto": Better.HIGHER,
        "Más bajo": Better.LOWER,
        "Más cerca del 2 %": Better.CLOSER_TO_TARGET,
    }
    rows = table(specification, "Indicador que se juzga")

    assert [row[0] for row in rows] == [d.texts.name for d in JUDGED]
    for definition, row in zip(JUDGED, rows, strict=True):
        rule = RULES[definition.id]
        assert rule.measure == measures[row[1]]
        assert rule.criterion.better is better[row[2]]
        assert rule.criterion.target == (2 if definition.id == "inflation" else None)
    grades = table(specification, "Grado")
    assert [row[1] for row in grades] == list(GRADE_TEXTS)
    for headline in CRISIS_HEADLINES.values():
        assert f"«{headline}»" in specification


def test_the_measure_has_its_own_unit_and_decimals(
    client: TestClient, loaded: Engine
) -> None:
    found = {i["id"]: i for i in ask(client)["indicators"]}

    def measure(indicator: str) -> list[object]:
        fields = ("measure", "unit", "decimals", "calculated", "better", "target")
        return [found[indicator][field] for field in fields]

    assert measure("gdp") == ["yearly_change", "%", 1, False, "higher", None]
    assert measure("industrial-production")[3] is True
    assert measure("ten-year-bond-yield") == ["level", "%", 2, False, "lower", None]
    assert measure("inflation")[4:] == ["closer_to_target", 2]


# --- Today, and just before each crisis ---


def test_value_is_the_yearly_change_or_the_level_of_the_indicator(
    client: TestClient, loaded: Engine
) -> None:
    today = ask(client)["today"]

    for definition in JUDGED:
        page = client.get(f"/indicators/{definition.id}").json()
        is_level = RULES[definition.id].measure == "level"
        expected = page["latest"] if is_level else page["yearly_change"]
        found = one(today, definition.id)
        assert found["value"] == expected["value"] is not None
        assert found["period"] == page["latest"]["period"]


def test_before_a_crisis_is_its_reference_point(
    client: TestClient, loaded: Engine
) -> None:
    body = ask(client)

    page = client.get("/indicators/unemployment-rate").json()
    for moment, comparison in zip(
        body["before_crises"], page["comparisons"], strict=True
    ):
        found = one(moment, "unemployment-rate")
        assert moment["label"] == comparison["label"]
        assert found["period"] == comparison["point_reference_period"]
        assert found["value"] == comparison["point"]["reference"]
        assert moment["headline"] == CRISIS_HEADLINES[moment["label"]]
    assert [one(m, "gdp")["period"] for m in body["before_crises"]] == [
        "2008-Q2",
        "2010-Q4",
        "2019-Q4",
    ]


def test_case_9_without_the_year_before_it_is_good_or_bad_but_has_no_trend(
    client: TestClient, loaded: Engine
) -> None:
    store(loaded, "unemployment-rate", {"2025-11": None})

    today = ask(client)["today"]
    found = one(today, "unemployment-rate")

    assert found["position"] is not None
    assert found["is_good"] is not None
    for field in ("position_year_before", "position_change", "trend"):
        assert found[field] is None
    assert today["counts"]["with_position"] == 11
    assert today["counts"]["with_trend"] == 10
    assert "de los 10 que se pueden comparar" in today["summary"]


def test_case_10_an_empty_last_period_has_no_data(
    client: TestClient, loaded: Engine
) -> None:
    store(loaded, "unemployment-rate", {"2026-11": None})

    today = ask(client)["today"]
    found = one(today, "unemployment-rate")

    assert found.pop("id") == "unemployment-rate"
    # It does not go back to October.
    assert found.pop("period") == "2026-11"
    assert found.pop("position_year_before") is not None
    assert set(found.values()) == {None}
    assert today["counts"]["with_position"] == today["counts"]["with_trend"] == 10
    assert "de los 10 indicadores" in today["summary"]


def test_case_13_a_revision_changes_past_positions(
    client: TestClient, loaded: Engine
) -> None:
    before = one(ask(client)["before_crises"][0], "unemployment-rate")
    # From one of the best months to the worst one.
    lowest = min(
        (p for p in wave(BY_ID["unemployment-rate"]) if p > "2009"),
        key=lambda p: Decimal(wave(BY_ID["unemployment-rate"])[p] or 0),
    )
    store(loaded, "unemployment-rate", {lowest: "99"})
    after = one(ask(client)["before_crises"][0], "unemployment-rate")

    assert after["value"] == before["value"]
    assert after["position"] > before["position"]


def test_case_17_position_change_comes_from_the_exact_positions(
    client: TestClient, clean_engine: Engine
) -> None:
    """1/12 is 8.3 and 5/12 is 41.7: subtracting those would give -33.4."""
    values = [5, 0, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 1]
    months = [*(f"2025-{month:02}" for month in range(1, 13)), "2026-01"]
    stored: Values = {m: str(v) for m, v in zip(months, values, strict=True)}
    ingest(clean_engine, BY_ID["consumer-confidence"], stored, LOADED)

    found = one(ask(client)["today"], "consumer-confidence")

    assert found["position"] == 8.3
    assert found["position_year_before"] == 41.7
    assert found["position_change"] == -33.3


def test_nothing_to_compare_has_no_sentences(
    client: TestClient, clean_engine: Engine
) -> None:
    ingest(clean_engine, BY_ID["unemployment-rate"], {"2026-11": "10"}, LOADED)

    body = ask(client)

    assert body["today"]["headline"] is None
    assert body["today"]["summary"] is None
    assert one(body["today"], "unemployment-rate")["value"] == 10
    # The headline of a crisis is fixed.
    assert body["before_crises"][0]["headline"] == CRISIS_HEADLINES["2008"]
    assert body["before_crises"][0]["summary"] is None


# --- Quarters ---


def test_case_12_the_unfinished_quarter_is_today_but_not_in_the_quarters(
    client: TestClient, loaded: Engine
) -> None:
    body = ask(client)

    assert one(body["today"], "capacity-utilisation")["period"] == "2026-Q4"
    assert one(body["today"], "inflation")["period"] == "2026-11"
    periods = [q["period"] for q in body["quarters"]]
    assert (periods[0], periods[-1], len(periods)) == ("2000-Q1", "2026-Q3", 107)


def test_a_quarter_is_its_last_month(client: TestClient, loaded: Engine) -> None:
    body = ask(client)
    quarters = {q["period"]: q for q in body["quarters"]}

    for moment, quarter in zip(
        body["before_crises"], ("2008-Q2", "2010-Q4", "2019-Q4"), strict=True
    ):
        assert quarters[quarter]["counts"] == moment["counts"]
        for found in quarters[quarter]["indicators"]:
            same = one(moment, found["id"])
            assert found == {key: same[key] for key in ("id", "position", "grade")}


def test_2000_has_no_trend(client: TestClient, loaded: Engine) -> None:
    counts = [q["counts"]["with_trend"] for q in ask(client)["quarters"][:5]]
    assert counts == [0, 0, 0, 0, 11]


def test_case_19_one_missing_indicator_is_left_out(
    client: TestClient, clean_engine: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    for definition in JUDGED:
        if definition.id != "gdp":
            store(clean_engine, definition.id)

    body = ask(client)

    for moment in (body, body["today"], *body["before_crises"], *body["quarters"]):
        assert len(moment["indicators"]) == 10
        assert "gdp" not in {i["id"] for i in moment["indicators"]}
    assert body["today"]["counts"]["with_position"] == 10
    assert body["quarters"][-1]["period"] == "2026-Q3"
    assert "Situation without gdp: series" in caplog.text


def test_case_19_a_change_that_is_not_defined(
    client: TestClient, loaded: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    store(loaded, "industrial-production", {"2015-03": "0"})

    assert len(ask(client)["indicators"]) == 10
    assert "Situation without industrial-production: Percent change" in caplog.text


# --- The answer ---


def test_legend_and_episodes(client: TestClient, loaded: Engine) -> None:
    body = ask(client)

    assert body["grades"] == [
        {"grade": grade, "text": text}
        for grade, text in enumerate(
            ["Muy mal", "Mal", "Algo mal", "Algo bien", "Bien", "Muy bien"], start=1
        )
    ]
    texts = {g["grade"]: g["text"] for g in body["grades"]}
    for found in body["today"]["indicators"]:
        assert found["grade_text"] == texts[found["grade"]]
    assert body["episodes"] == client.get("/indicators/gdp").json()["episodes"]


def test_the_whole_answer_comes_from_one_snapshot(
    client: TestClient, loaded: Engine
) -> None:
    before = ask(client)
    engine: Engine = client.app.state.engine  # type: ignore[attr-defined]
    statements = []

    def ingest_after_first_query(*args: object) -> None:
        statements.append(str(args[2]))
        if "FROM series" in str(args[2]):
            store(loaded, "gdp", {"2026-Q4": "99"})

    event.listen(engine, "after_cursor_execute", ingest_after_first_query)
    during = ask(client)
    event.remove(engine, "after_cursor_execute", ingest_after_first_query)

    assert during == before
    assert len([s for s in statements if "FROM" in s]) == 2
    assert ask(client) != before


def test_example_of_the_contract(client: TestClient, loaded: Engine) -> None:
    document = load(EXAMPLE)

    SituationResponse.model_validate_json(json.dumps(document))
    assert ask(client) == document


def test_every_field_is_in_the_contract() -> None:
    contract = (API_DOCS / "contrato-indicadores.md").read_text(encoding="utf-8")
    section = contract.partition("## Respuesta de `GET /situation`")[2]
    section = section.partition("\n## ")[0]
    document = load(EXAMPLE)
    moment = document["before_crises"][0]
    for fields in (
        document,
        document["indicators"][0],
        moment,
        moment["counts"],
        moment["indicators"][0],
        document["quarters"][0],
        document["episodes"][0],
        document["grades"][0],
    ):
        for field in fields:
            assert f"`{field}`" in section or f".{field}`" in section, field


# --- Requests ---


@pytest.mark.parametrize("url", [DATABASE_DOWN, None], ids=["down", "no-database"])
def test_case_16_without_database_it_is_503(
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
    assert "Situation not available" in caplog.text
    for secret in ("s3cret", "reader", "private_db"):
        assert secret not in caplog.text


def test_no_indicator_can_be_calculated(client: TestClient) -> None:
    response = client.get(URL)

    assert (response.status_code, response.json()) == (503, UNAVAILABLE)


def test_an_unexpected_error_is_not_hidden(
    client: TestClient, loaded: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*_: object) -> None:
        raise ValueError("a defect")

    monkeypatch.setattr(situation, "checked_history", fail)

    with pytest.raises(ValueError, match="a defect"):
        client.get(URL)


@pytest.mark.parametrize("query", ["?from=2008-07", "?x", "?="])
def test_case_16_parameters_are_refused(client: TestClient, query: str) -> None:
    response = client.get(f"{URL}{query}")

    assert (response.status_code, response.json()) == (
        422,
        {"detail": "Parámetro desconocido."},
    )


@pytest.mark.parametrize("path", [URL, f"{URL}/"])
@pytest.mark.parametrize("method", ["POST", "PUT", "DELETE", "HEAD", "OPTIONS"])
def test_case_16_only_get(client: TestClient, method: str, path: str) -> None:
    response = client.request(method, path)

    assert response.status_code == 405
    assert response.headers["allow"] == "GET"
    if method != "HEAD":
        assert response.json() == {"detail": "Operación no permitida."}


def test_final_slash_is_the_same_answer(client: TestClient, loaded: Engine) -> None:
    response = client.get(f"{URL}/", follow_redirects=False)

    assert response.status_code == 200
    assert response.json() == ask(client)


def test_openapi_describes_it(client: TestClient) -> None:
    operation = client.get("/openapi.json").json()["paths"][URL]

    assert list(operation) == ["get"]
    assert "parameters" not in operation["get"]
    assert set(operation["get"]["responses"]) == {"200", "422", "503"}
