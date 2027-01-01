"""GET /indicators/{id}/main-series against the test database.

Contract: docs/api/contrato-indicadores.md. All the data is made up. "Case n"
is the row n of the cases validated by Pablo on 2027-01-01; the averages are
also in test_analytics_moments.py, and the wrong requests, in
test_indicators_endpoint.py.
"""

import json
from collections.abc import Iterator
from typing import Any

import pytest
from conftest import local_test_database_url
from contract_helpers import API_DOCS, FieldPath, at, load, objects, table
from fastapi.testclient import TestClient
from pydantic import TypeAdapter, ValidationError
from sqlalchemy import Engine
from test_indicators_endpoint import (
    GDP,
    HOME_SALES,
    PRODUCTION,
    UNAVAILABLE,
    UNEMPLOYMENT,
    Values,
    periods,
    rows,
    store,
)

from observatorio.analytics.series import Frequency
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.indicators import BY_ID
from observatorio.api.main import create_app
from observatorio.api.main_series_models import (
    MainSeriesResponse,
    MonthlyMainSeriesResponse,
    QuarterlyMainSeriesResponse,
)
from observatorio.storage.database import DATABASE_URL_VARIABLE

CONTRACT = (API_DOCS / "contrato-indicadores.md").read_text(encoding="utf-8")
SECTION = CONTRACT.partition("## Respuesta de `GET /indicators/{id}/main-series`")[2]
SECTION = SECTION.partition("\n## ")[0]
EXAMPLES = {
    "main-series-quarterly.fictitious.json": "indicator-quarterly.fictitious.json",
    "main-series-monthly.fictitious.json": "indicator-monthly.fictitious.json",
    "main-series-averages.fictitious.json": (
        "indicator-change-not-calculated.fictitious.json"
    ),
}
ADAPTER: TypeAdapter[MonthlyMainSeriesResponse | QuarterlyMainSeriesResponse] = (
    TypeAdapter(MainSeriesResponse)
)
GROWTH = [
    "gdp",
    "industrial-production",
    "capital-goods-production",
    "household-consumption",
]


@pytest.fixture
def client(
    clean_engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> Iterator[TestClient]:
    """An unexpected error is raised in the test, not answered with a 500."""
    monkeypatch.setenv(DATABASE_URL_VARIABLE, local_test_database_url())
    with TestClient(create_app()) as started:
        yield started


def read(client: TestClient, definition: Definition) -> dict[str, Any]:
    response = client.get(f"/indicators/{definition.id}/main-series")
    assert response.status_code == 200, response.text
    body: dict[str, Any] = response.json()
    return body


def store_all(engine: Engine, definition: Definition) -> None:
    """From 1999 to 2026, with a flag in the level and another in the changes."""
    monthly = definition.frequency is Frequency.MONTHLY
    first, last = ("1999-01", "2026-10") if monthly else ("1999-Q1", "2026-Q3")
    if definition is HOME_SALES:
        first = "2007-01"
    every = periods(definition, first, last)
    for number, code in enumerate(definition.series_codes):
        values: Values = {
            p: (f"{100 + i * (37 + number) % 50}.{i % 10}{i % 7}", "epb"[number])
            for i, p in enumerate(every)
        }
        store(engine, values, definition=definition, code=code)


@pytest.mark.parametrize("definition", DEFINITIONS, ids=lambda d: d.id)
def test_case_13_it_ends_with_the_main_figure(
    client: TestClient, clean_engine: Engine, definition: Definition
) -> None:
    store_all(clean_engine, definition)

    body = read(client, definition)
    one = client.get(f"/indicators/{definition.id}").json()

    for key in ("id", "name", "frequency", "episodes"):
        assert body[key] == one[key]
    assert body["source_name"] == one["source"]["name"]
    assert body["latest"]["period"] == one["latest"]["period"]
    assert body["series"][-1] == {k: body["latest"][k] for k in ("period", "value")}
    if definition.id in GROWTH:
        change = one["yearly_change"]
        assert body["measure"] == "yearly_change"
        assert body["latest"]["value"] == change["value"]
        assert (body["unit"], body["decimals"]) == ("%", one["change_decimals"])
        assert body["calculated"] is change["calculated"]
        # That of the published change; the level's, if we calculate it (P4).
        assert body["latest"]["flag"] == ("e" if change["calculated"] else "b")
    else:
        assert (body["unit"], body["decimals"]) == (one["unit"], one["level_decimals"])
        assert body["latest"]["flag"] == one["latest"]["flag"] == "e"
        if definition is HOME_SALES:
            moments = client.get("/indicators/home-sales/moments").json()
            assert (body["measure"], body["calculated"]) == ("average", True)
            assert body["latest"]["value"] == moments["current"]["value"]
            assert body["series"][:-1] == [
                {k: m[k] for k in ("period", "value")} for m in moments["moments"]
            ]
        else:
            assert (body["measure"], body["calculated"]) == ("level", False)
            assert body["series"] == [
                {k: o[k] for k in ("period", "value")} for o in one["series"]
            ]
    start = "2000-01" if definition.frequency is Frequency.MONTHLY else "2000-Q1"
    expected = "2007-12" if definition is HOME_SALES else start
    assert body["series"][0]["period"] == expected


def test_case_11_an_empty_month_leaves_its_12_averages_empty(
    client: TestClient, clean_engine: Engine
) -> None:
    every = periods(HOME_SALES, "2007-01", "2010-12")
    values: Values = dict.fromkeys(every, ("100", None))
    store(clean_engine, values | {"2008-06": (None, None)}, definition=HOME_SALES)

    body = read(client, HOME_SALES)

    assert body["series"][0] == {"period": "2007-12", "value": 100}
    empty = [o["period"] for o in body["series"] if o["value"] is None]
    assert empty == periods(HOME_SALES, "2008-06", "2009-05")
    assert body["latest"] == {"period": "2010-12", "value": 100, "flag": None}


def test_case_12_gdp_sends_the_published_figures(
    client: TestClient, clean_engine: Engine
) -> None:
    """The levels double every quarter: the published ones say otherwise."""
    every = periods(GDP, "2025-Q1", "2026-Q2")
    levels: Values = {p: (str(2**i), "p") for i, p in enumerate(every)}
    published: Values = {p: (f"{i}.1", None) for i, p in enumerate(every)}
    for code in GDP.series_codes:
        store(
            clean_engine,
            levels if code == GDP.series_code else published,
            definition=GDP,
            code=code,
        )

    body = read(client, GDP)

    assert [o["value"] for o in body["series"]] == [0.1, 1.1, 2.1, 3.1, 4.1, 5.1]
    assert body["latest"] == {"period": "2026-Q2", "value": 5.1, "flag": None}


@pytest.mark.parametrize(("last", "value"), [("2026-Q1", None), ("2026-Q3", 7)])
def test_it_ends_with_the_last_period_of_the_level(
    client: TestClient, clean_engine: Engine, last: str, value: float | None
) -> None:
    """The level has 2026-Q2; its published change ends before or after."""
    levels: Values = dict.fromkeys(periods(GDP, "2025-Q1", "2026-Q2"), ("5", "p"))
    published: Values = dict.fromkeys(periods(GDP, "2025-Q1", last), ("7", "b"))
    for code in GDP.series_codes:
        store(
            clean_engine,
            levels if code == GDP.series_code else published,
            definition=GDP,
            code=code,
        )

    body = read(client, GDP)

    flag = None if value is None else "b"
    assert body["latest"] == {"period": "2026-Q2", "value": value, "flag": flag}
    assert body["series"][-1] == {"period": "2026-Q2", "value": value}


def test_empty_and_missing_periods(client: TestClient, clean_engine: Engine) -> None:
    store(
        clean_engine,
        {"2026-01": ("10", None), "2026-03": ("12", None), "2026-04": (None, "u")},
    )

    body = read(client, UNEMPLOYMENT)

    assert [o["value"] for o in body["series"]] == [10, None, 12, None]
    assert body["latest"] == {"period": "2026-04", "value": None, "flag": "u"}


def test_less_than_a_year_of_sales_has_no_average(
    client: TestClient, clean_engine: Engine
) -> None:
    store(
        clean_engine,
        dict.fromkeys(periods(HOME_SALES, "2007-01", "2007-03"), ("5", None)),
        definition=HOME_SALES,
    )

    assert read(client, HOME_SALES)["series"] == [{"period": "2007-03", "value": None}]


@pytest.mark.parametrize(
    ("definition", "expected"),
    [(PRODUCTION, 503), (HOME_SALES, 200), (UNEMPLOYMENT, 200)],
    ids=lambda x: x.id if isinstance(x, Definition) else str(x),
)
def test_a_base_of_zero_only_matters_if_it_is_used(
    client: TestClient, clean_engine: Engine, definition: Definition, expected: int
) -> None:
    every = periods(definition, "2007-01", "2009-12")
    values: Values = dict.fromkeys(every, ("120", None))
    for code in definition.series_codes:
        store(
            clean_engine,
            values | {"2007-01": ("0", None)},
            definition=definition,
            code=code,
        )

    response = client.get(f"/indicators/{definition.id}/main-series")

    assert response.status_code == expected
    if expected == 503:
        assert response.json() == {"detail": UNAVAILABLE}


# --- The contract ---


def test_measures_match_the_contract() -> None:
    names = {
        "level": "Nivel",
        "yearly_change": "Variación anual",
        "average": "Media de 12 meses",
    }

    assert [
        [d.id, names[d.main_measure], d.texts.main_measure] for d in DEFINITIONS
    ] == table(CONTRACT, "`id` de la serie")
    assert [d.id for d in DEFINITIONS if d.main_measure == "yearly_change"] == GROWTH


def store_source(engine: Engine, name: str) -> Definition:
    """The example of the indicator and, if it is published, its yearly change."""
    source = load(name)
    definition = BY_ID[source["id"]]
    *others, yearly = definition.series_codes
    for code in others if definition is GDP else definition.series_codes:
        store(engine, rows(source), definition=definition, code=code)
    if definition is GDP:
        levels = [o["value"] for o in source["series"]]
        changes: Values = {
            o["period"]: (
                None if i < 4 else f"{(o['value'] / levels[i - 4] - 1) * 100:.1f}",
                None if i < 4 else o["flag"],
            )
            for i, o in enumerate(source["series"])
        }
        store(engine, changes, definition=definition, code=yearly)
    return definition


@pytest.mark.parametrize(("name", "source"), EXAMPLES.items())
def test_example_of_the_contract(
    client: TestClient, clean_engine: Engine, name: str, source: str
) -> None:
    document = load(name)

    answer = ADAPTER.validate_json(json.dumps(document))
    assert answer.model_dump(mode="json") == document
    assert read(client, store_source(clean_engine, source)) == document


@pytest.mark.parametrize("change", ["missing", "unknown"])
@pytest.mark.parametrize(
    ("name", "path"),
    [(name, path) for name in EXAMPLES for path in objects(load(name))],
    ids=str,
)
def test_a_missing_or_unknown_field_is_rejected(
    name: str, path: FieldPath, change: str
) -> None:
    document = load(name)
    node = at(document, path)
    if change == "missing":
        del node[next(iter(node))]
    else:
        node["unknown"] = "x"

    with pytest.raises(ValidationError):
        ADAPTER.validate_json(json.dumps(document))


@pytest.mark.parametrize(
    ("field", "value"), [("period", "2000-Q1"), ("value", 10.25), ("value", "10")]
)
def test_a_wrong_value_is_rejected(field: str, value: object) -> None:
    document = load("main-series-monthly.fictitious.json")
    document["series"][0][field] = value

    with pytest.raises(ValidationError):
        ADAPTER.validate_json(json.dumps(document))


def test_every_field_is_in_the_contract() -> None:
    document = load("main-series-monthly.fictitious.json")
    for field in document:
        assert f"`{field}`" in SECTION, field
    for field in document["latest"]:
        assert f"`{field}`" in SECTION or f"`latest.{field}`" in SECTION, field
