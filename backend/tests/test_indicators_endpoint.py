"""GET /indicators and what is under it, against the test database.

Contract: docs/api/contrato-indicadores.md. All the data is made up. "Case n"
is the row n of the table of cases validated by Pablo on 2026-12-28. The figures
of GET /indicators/{id}/moments are in test_moments_endpoint.py, and those of
GET /indicators/{id}/main-series, in test_main_series_endpoint.py.
"""

import json
import logging
from collections.abc import Callable, Iterator
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from datetime import UTC, datetime
from decimal import Decimal
from itertools import product
from threading import Event, Semaphore
from typing import Any
from urllib.parse import quote

import pytest
from conftest import local_test_database_url
from contract_helpers import load
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from observatorio.analytics.changes import quarterly_change, yearly_change
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import Frequency, shift_months
from observatorio.analytics.series import Observation as Point
from observatorio.analytics.series import Series as PointSeries
from observatorio.api import indicators
from observatorio.api.definitions import DEFINITIONS, Definition, Published
from observatorio.api.indicators import BY_ID
from observatorio.api.main import create_app
from observatorio.api.periods import parse_period, period_text
from observatorio.storage import database
from observatorio.storage.database import DATABASE_URL_VARIABLE
from observatorio.storage.models import Observation, Series

URL = "/indicators/unemployment-rate"
MOMENTS_URL = f"{URL}/moments"
MAIN_SERIES_URL = f"{URL}/main-series"
NOT_ALLOWED = "Operación no permitida."
NOT_FOUND = "Indicador no encontrado."
UNKNOWN_PARAMETER = "Parámetro desconocido."
REPEATED_OR_EMPTY = "Parámetro repetido o vacío."
WRONG_MONTH = "Periodo no válido. Formato esperado: 2008-07."
WRONG_QUARTER = "Periodo no válido. Formato esperado: 2008-Q3."
WRONG_ORDER = "El periodo inicial es posterior al final."
UNAVAILABLE = "Los datos no están disponibles en este momento."
NOON = datetime(2026, 12, 2, 11, 0, tzinfo=UTC)
ORIGIN = "http://localhost:5173"
# Nothing listens on port 1.
DATABASE_DOWN = "postgresql+psycopg://reader:s3cret@127.0.0.1:1/private_db"
SQL_INJECTION = "2008-07'; DROP TABLE series; --"

UNEMPLOYMENT = BY_ID["unemployment-rate"]
GDP = BY_ID["gdp"]
HOME_SALES = BY_ID["home-sales"]
PRODUCTION = BY_ID["industrial-production"]

NewClient = Callable[..., TestClient]
Values = dict[str, tuple[str | None, str | None]]


@pytest.fixture
def new_client(monkeypatch: pytest.MonkeyPatch) -> Iterator[NewClient]:
    """Start the API with these environment variables only."""
    with ExitStack() as stack:

        def start(database_url: str | None, origins: str | None = None) -> TestClient:
            for name, value in (
                (DATABASE_URL_VARIABLE, database_url),
                ("CORS_ALLOWED_ORIGINS", origins),
            ):
                if value is None:
                    monkeypatch.delenv(name, raising=False)
                else:
                    monkeypatch.setenv(name, value)
            return stack.enter_context(TestClient(create_app()))

        yield start


@pytest.fixture
def client(clean_engine: Engine, new_client: NewClient) -> TestClient:
    """An unexpected error is raised in the test, not answered with a 500."""
    return new_client(local_test_database_url())


def store(
    engine: Engine,
    values: Values,
    updated: datetime | None = NOON,
    fetched: datetime | None = NOON,
    definition: Definition = UNEMPLOYMENT,
    code: str | None = None,
) -> None:
    """Store {"2026-10": (value, flag)} as the level, or as another series."""
    with Session(engine) as session, session.begin():
        series = Series(
            source=definition.source.code,
            source_code=code or definition.series_code,
            frequency=definition.frequency.value,
            source_updated_at=updated,
            last_fetched_at=fetched,
        )
        session.add(series)
        session.flush()
        for text, (value, flag) in values.items():
            period = parse_period(text, definition.frequency)
            assert period is not None, text
            session.add(
                Observation(
                    series_id=series.id,
                    period=period,
                    value=None if value is None else Decimal(value),
                    source_flag=flag,
                    fetched_at=NOON,
                )
            )


def published_codes(definition: Definition) -> list[str]:
    return list(definition.series_codes[1:])


def periods(definition: Definition, first: str, last: str) -> list[str]:
    """Every period between those two, both included."""
    start = parse_period(first, definition.frequency)
    end = parse_period(last, definition.frequency)
    assert start is not None and end is not None
    found = [start]
    while found[-1] < end:
        found.append(shift_months(found[-1], definition.frequency.months))
    return [period_text(p, definition.frequency) for p in found]


def rows(document: dict[str, Any]) -> Values:
    """The rows that should produce the series of an example."""
    return {
        item["period"]: (
            None if item["value"] is None else str(item["value"]),
            item["flag"],
        )
        for item in document["series"]
    }


def noon_utc(day: str | None) -> datetime | None:
    if day is None:
        return None
    return datetime.fromisoformat(f"{day}T12:00:00+00:00")


def store_example(engine: Engine, document: dict[str, Any]) -> None:
    source = document["source"]
    store(
        engine,
        rows(document),
        noon_utc(source["updated_on"]),
        noon_utc(source["fetched_on"]),
        BY_ID[document["id"]],
    )


# --- The examples of the contract ---


@pytest.mark.parametrize(
    "name",
    [
        "indicator-monthly.fictitious.json",
        "indicator-change-not-calculated.fictitious.json",
    ],
)
def test_calculated_example_of_the_contract(
    client: TestClient, clean_engine: Engine, name: str
) -> None:
    document = load(name)
    store_example(clean_engine, document)

    response = client.get(f"/indicators/{document['id']}")

    assert response.status_code == 200
    assert response.json() == document


def test_published_example_of_the_contract(
    client: TestClient, clean_engine: Engine
) -> None:
    document = load("indicator-quarterly.fictitious.json")
    store_example(clean_engine, document)
    points = []
    for text, (value, _) in rows(document).items():
        period = parse_period(text, Frequency.QUARTERLY)
        assert period is not None and value is not None
        points.append(Point(period, Decimal(value)))
    level = PointSeries(Frequency.QUARTERLY, tuple(points))
    # The published changes of the example are those of its own levels.
    for code, calculate, key in zip(
        published_codes(GDP),
        (quarterly_change, yearly_change),
        ("quarterly_change", "yearly_change"),
        strict=True,
    ):
        changes = calculate(level, GDP.calculation_unit).observations
        values: Values = {
            period_text(o.period, Frequency.QUARTERLY): (
                str(round_half_away(o.value, 1)),
                None,
            )
            for o in changes
            if o.value is not None
        }
        last = document["latest"]["period"]
        values[last] = (values[last][0], document[key]["flag"])
        store(clean_engine, values, definition=GDP, code=code)

    response = client.get("/indicators/gdp")

    assert response.status_code == 200
    assert response.json() == document


def test_list_is_the_example_of_the_contract(new_client: NewClient) -> None:
    response = new_client(None).get("/indicators")

    assert response.status_code == 200
    assert response.json() == load("indicator-list.fictitious.json")


def same_fields(answer: dict[str, Any], shape: dict[str, Any]) -> dict[str, Any]:
    """The answer without the fields that the other document does not have."""
    return {
        key: same_fields(answer[key], value) if isinstance(value, dict) else answer[key]
        for key, value in shape.items()
    }


@pytest.mark.parametrize(
    "name",
    [
        "unemployment-rate.fictitious.json",
        "unemployment-rate-no-data.fictitious.json",
    ],
)
def test_unemployment_rate_keeps_what_the_frontend_reads(
    client: TestClient, clean_engine: Engine, name: str
) -> None:
    document = load(name)
    store_example(clean_engine, document)

    assert same_fields(client.get(URL).json(), document) == document


# --- The 18 indicators ---


@pytest.mark.parametrize("definition", DEFINITIONS, ids=lambda d: d.id)
def test_every_indicator(
    client: TestClient, clean_engine: Engine, definition: Definition
) -> None:
    is_monthly = definition.frequency is Frequency.MONTHLY
    short, per_year = ("monthly", 12) if is_monthly else ("quarterly", 4)
    start, end = ("1999-01", "2026-10") if is_monthly else ("1999-Q1", "2026-Q3")
    every = periods(definition, start, end)
    # The level grows by one each period.
    top = 100 + len(every) - 1
    store(
        clean_engine,
        {p: (str(100 + i), None) for i, p in enumerate(every)},
        definition=definition,
    )
    for number, code in enumerate(published_codes(definition)):
        values: Values = {p: ("0.7", None) for p in every[1:-1]}
        values[end] = (f"0.{8 + number}", "p")
        store(clean_engine, values, definition=definition, code=code)

    response = client.get(f"/indicators/{definition.id}")
    body = response.json()

    assert response.status_code == 200
    assert (body["id"], body["frequency"]) == (definition.id, definition.frequency)
    assert body["latest"] == {"period": end, "value": top, "flag": None}
    assert body["percentile"] == 100
    # The lowest is the first of 2000: the levels of 1999 do not count.
    assert (body["history_minimum"], body["history_maximum"]) == (100 + per_year, top)
    assert body["name"] == definition.texts.name
    assert body["technical_name"] == definition.texts.technical_name
    assert body["what_it_measures"] == definition.texts.what_it_measures
    assert body["comparison_basis"] == (
        "average" if definition is HOME_SALES else "point"
    )
    assert body["late_start"] is None
    assert [item["period"] for item in body["series"]] == every[per_year:]
    assert [c["label"] for c in body["comparisons"]] == ["2008", "2012", "2020"]
    assert [c["point_reference_period"] for c in body["comparisons"]] == (
        ["2008-06", "2010-12", "2019-12"]
        if is_monthly
        else ["2008-Q2", "2010-Q4", "2019-Q4"]
    )
    assert body["source"]["series_code"] == definition.series_code

    published = iter((0.8, 0.9))
    for key, origin, step in (
        (f"{short}_change", definition.short_change, 1),
        ("yearly_change", definition.yearly_change, per_year),
    ):
        change = body[key]
        if origin is None:
            assert change is None
        elif isinstance(origin, Published):
            assert change == {
                "value": next(published),
                "unit": definition.change_unit,
                "calculated": False,
                "flag": "p",
                "percentile": 100,
            }
        else:
            expected = Decimal(step)
            if definition.change_unit == "%":
                expected = expected * 100 / (top - step)
            assert change["value"] == float(
                round_half_away(expected, definition.change_decimals)
            )
            assert change["unit"] == definition.change_unit
            assert (change["calculated"], change["flag"]) == (True, None)


def test_bond_yield_has_two_decimals(client: TestClient, clean_engine: Engine) -> None:
    bond = BY_ID["ten-year-bond-yield"]
    store(
        clean_engine,
        {"2025-11": ("3.112", None), "2026-11": ("3.275", None)},
        updated=None,
        definition=bond,
    )

    body = client.get("/indicators/ten-year-bond-yield").json()

    assert body["latest"]["value"] == 3.28
    # Exact: 0.163. From the rounded levels it would be 0.17.
    assert body["yearly_change"]["value"] == 0.16
    assert body["source"]["updated_on"] is None


# --- The rules of the data ---


def test_missing_month_is_sent_empty(client: TestClient, clean_engine: Engine) -> None:
    store(clean_engine, {"2000-01": ("10", None), "2000-03": ("11", "p")})

    body = client.get(URL).json()

    assert body["series"] == [
        {"period": "2000-01", "value": 10.0, "flag": None},
        {"period": "2000-02", "value": None, "flag": None},
        {"period": "2000-03", "value": 11.0, "flag": "p"},
    ]
    # February is missing: January is never used in its place (rule R12).
    assert body["monthly_change"]["value"] is None


def test_series_that_starts_late_is_not_filled(
    client: TestClient, clean_engine: Engine
) -> None:
    store(
        clean_engine,
        {"2007-01": ("5", None), "2007-02": ("6", None)},
        definition=HOME_SALES,
    )

    body = client.get("/indicators/home-sales").json()

    assert body["late_start"] == "2007-01"
    assert [item["period"] for item in body["series"]] == ["2007-01", "2007-02"]
    assert body["monthly_change"] is None
    assert body["yearly_change"]["value"] is None


def test_empty_last_month_is_the_latest(
    client: TestClient, clean_engine: Engine
) -> None:
    store(
        clean_engine,
        {"2000-01": ("9", None), "2001-01": ("10", None), "2001-02": (None, "c")},
    )

    body = client.get(URL).json()

    assert body["latest"] == {"period": "2001-02", "value": None, "flag": "c"}
    assert body["monthly_change"]["value"] is None
    assert body["yearly_change"]["value"] is None
    assert body["percentile"] is None
    # The history still has them.
    assert (body["history_minimum"], body["history_maximum"]) == (9, 10)
    # The dates of the crises are fixed, with or without data.
    assert body["comparisons"][0]["point"]["reference"] is None
    assert body["comparisons"][0]["point_reference_period"] == "2008-06"


def test_history_without_any_value_has_no_extremes(
    client: TestClient, clean_engine: Engine
) -> None:
    store(clean_engine, {"1999-12": ("9", None), "2000-01": (None, "c")})

    body = client.get(URL).json()

    assert body["history_minimum"] is None
    assert body["history_maximum"] is None


def test_extremes_are_rounded_like_the_level(
    client: TestClient, clean_engine: Engine
) -> None:
    store(clean_engine, {"2000-01": ("-12.25", None), "2000-02": ("12.25", None)})

    body = client.get(URL).json()

    assert (body["history_minimum"], body["history_maximum"]) == (-12.3, 12.3)


def test_data_before_2000_only_feeds_the_changes(
    client: TestClient, clean_engine: Engine
) -> None:
    store(
        clean_engine,
        {"1999-01": ("15", None), "1999-12": ("14", None), "2000-01": ("13.5", None)},
    )

    body = client.get(URL).json()

    assert [item["period"] for item in body["series"]] == ["2000-01"]
    assert body["monthly_change"]["value"] == -0.5
    assert body["yearly_change"]["value"] == -1.5
    assert body["percentile"] is None


def test_ties_are_rounded_away_from_zero_at_the_end(
    client: TestClient, clean_engine: Engine
) -> None:
    store(
        clean_engine,
        {
            "2000-01": ("12.29", None),
            "2000-12": ("12.50", None),
            "2001-01": ("12.25", None),
        },
    )

    response = client.get(URL)
    body = response.json()

    assert body["latest"]["value"] == 12.3
    # Exact: 12.25 - 12.50 = -0.25. From rounded values it would be -0.2.
    assert body["monthly_change"]["value"] == -0.3
    # -0.04 is zero, without a sign.
    assert body["yearly_change"]["value"] == 0
    assert "-0.0" not in response.text


@pytest.mark.parametrize(
    ("instant", "day"),
    [
        # Winter: Madrid is one hour ahead of UTC.
        (datetime(2026, 12, 2, 22, 59, tzinfo=UTC), "2026-12-02"),
        (datetime(2026, 12, 2, 23, 0, tzinfo=UTC), "2026-12-03"),
        # Summer: two hours.
        (datetime(2026, 7, 1, 21, 59, tzinfo=UTC), "2026-07-01"),
        (datetime(2026, 7, 1, 22, 0, tzinfo=UTC), "2026-07-02"),
    ],
)
def test_days_are_those_of_madrid(
    client: TestClient, clean_engine: Engine, instant: datetime, day: str
) -> None:
    store(clean_engine, {"2000-01": ("10", None)}, instant, instant)

    source = client.get(URL).json()["source"]

    assert (source["updated_on"], source["fetched_on"]) == (day, day)


# --- Published changes and an ingestion that stores each series on its own ---


def store_gdp(engine: Engine, level_until: str, changes_until: str) -> None:
    level = periods(GDP, "2024-Q1", level_until)
    store(
        engine,
        {p: (str(1000 + i), None) for i, p in enumerate(level)},
        definition=GDP,
    )
    for code in published_codes(GDP):
        every = periods(GDP, "2024-Q1", changes_until)
        store(
            engine,
            {p: (f"0.{i + 1}", "p") for i, p in enumerate(every)},
            definition=GDP,
            code=code,
        )


def test_new_level_with_the_old_change_has_no_change(
    client: TestClient, clean_engine: Engine
) -> None:
    """A request between the two, or an ingestion that failed for the change."""
    store_gdp(clean_engine, level_until="2025-Q2", changes_until="2025-Q1")

    body = client.get("/indicators/gdp").json()

    assert body["latest"]["period"] == "2025-Q2"
    for key in ("quarterly_change", "yearly_change"):
        assert body[key] == {
            "value": None,
            "unit": "%",
            "calculated": False,
            "flag": None,
            "percentile": None,
        }


def test_change_later_than_the_level_is_ignored(
    client: TestClient, clean_engine: Engine
) -> None:
    store_gdp(clean_engine, level_until="2025-Q1", changes_until="2025-Q3")

    body = client.get("/indicators/gdp").json()

    assert body["latest"]["period"] == "2025-Q1"
    for key in ("quarterly_change", "yearly_change"):
        assert body[key]["value"] == 0.5
        # Above every earlier one; the two later ones are higher.
        assert body[key]["percentile"] == 100


# --- The date filter ---


@pytest.fixture
def long_history(clean_engine: Engine) -> None:
    """Unemployment from 1999, home sales from 2007 and GDP, until 2026."""
    for definition, start, end in (
        (UNEMPLOYMENT, "1999-01", "2026-10"),
        (HOME_SALES, "2007-01", "2026-10"),
        (GDP, "1999-Q1", "2026-Q3"),
    ):
        every = periods(definition, start, end)
        for code in definition.series_codes:
            store(
                clean_engine,
                {p: (str(10 + i % 17), None) for i, p in enumerate(every)},
                definition=definition,
                code=code,
            )


@pytest.mark.usefixtures("long_history")
@pytest.mark.parametrize(
    ("indicator", "query", "expected"),
    [
        pytest.param(
            "unemployment-rate",
            "from=2008-07&to=2009-12",
            ("2008-07", "2009-12", 18),
            id="case 1",
        ),
        pytest.param(
            "gdp", "from=2008-Q3&to=2009-Q4", ("2008-Q3", "2009-Q4", 6), id="case 1 Q"
        ),
        pytest.param(
            "unemployment-rate",
            "from=2026-01",
            ("2026-01", "2026-10", 10),
            id="case 2 from",
        ),
        pytest.param("gdp", "to=2000-Q4", ("2000-Q1", "2000-Q4", 4), id="case 2 to"),
        pytest.param(
            "unemployment-rate",
            "from=2008-07&to=2008-07",
            ("2008-07", "2008-07", 1),
            id="case 3",
        ),
        pytest.param(
            "unemployment-rate", "from=1950-01&to=1960-12", None, id="case 4 past"
        ),
        pytest.param("unemployment-rate", "from=2050-01", None, id="case 4 future"),
        pytest.param("home-sales", "from=2000-01&to=2005-12", None, id="case 5"),
        pytest.param(
            "unemployment-rate",
            "from=1990-01&to=2000-03",
            ("2000-01", "2000-03", 3),
            id="case 6",
        ),
        pytest.param("unemployment-rate", "from=9999-12", None, id="case 7 from"),
        pytest.param(
            "unemployment-rate",
            "to=9999-12",
            ("2000-01", "2026-10", 322),
            id="case 7 to",
        ),
        pytest.param("gdp", "from=9999-Q4&to=9999-Q4", None, id="case 7 Q"),
        pytest.param(
            "unemployment-rate",
            "to=0001-01",
            None,
            id="first year of the calendar",
        ),
    ],
)
def test_filter_only_cuts_the_series(
    client: TestClient,
    indicator: str,
    query: str,
    expected: tuple[str, str, int] | None,
) -> None:
    whole = client.get(f"/indicators/{indicator}").json()

    response = client.get(f"/indicators/{indicator}?{query}")
    body = response.json()

    assert response.status_code == 200
    series = body.pop("series")
    every = whole.pop("series")
    if expected is None:
        assert series == []
    else:
        first, last, count = expected
        assert (series[0]["period"], series[-1]["period"]) == (first, last)
        assert len(series) == count
        start = every.index(series[0])
        assert series == every[start : start + count]
    # Everything else: last value, changes, percentiles, extremes, comparisons.
    assert body == whole


# --- Errors ---

UNKNOWN_IDS = [
    "invented",
    "GDP",
    "/",
    "gdp/",
    "a/b",
    "gdp ",
    "1' OR '1'='1",
    "gdp'; DROP TABLE series; --",
    "\U0001f4c9\U0001f1ea\U0001f1f8",
    "\x00",
    "gdp\x00",
    "gdp\n",
    "gdp\nx",
    "x" * 50_000,
]


# Case 8, case 9 and case 11.
@pytest.mark.parametrize("indicator", UNKNOWN_IDS, ids=lambda x: ascii(x[:30]))
# Case 10: the indicator goes first, whatever comes after it.
@pytest.mark.parametrize("query", ["", "?from=2008-13", "?unknown=1", "?from="])
def test_unknown_indicator_is_404(
    new_client: NewClient, indicator: str, query: str
) -> None:
    response = new_client(None).get(f"/indicators/{quote(indicator, safe='/')}{query}")

    assert response.status_code == 404
    assert response.json() == {"detail": NOT_FOUND}


@pytest.mark.parametrize("indicator", UNKNOWN_IDS, ids=lambda x: ascii(x[:30]))
@pytest.mark.parametrize("query", ["", "?unknown=1"])
@pytest.mark.parametrize("part", ["moments", "main-series"])
def test_a_part_of_an_unknown_indicator_is_404(
    new_client: NewClient, indicator: str, part: str, query: str
) -> None:
    path = f"/indicators/{quote(indicator, safe='/')}/{part}{query}"
    response = new_client(None).get(path)

    assert response.status_code == 404
    assert response.json() == {"detail": NOT_FOUND}


@pytest.mark.parametrize(
    "path",
    [
        "/indicators/moments",
        "/indicators//moments",
        f"{MOMENTS_URL}/",
        f"{MOMENTS_URL}%0A",
        f"{MOMENTS_URL}/moments",
        f"{URL}/Moments",
        "/indicators/main-series",
        "/indicators//main-series",
        f"{MAIN_SERIES_URL}/",
        f"{MAIN_SERIES_URL}%0A",
        f"{MAIN_SERIES_URL}/main-series",
        f"{MAIN_SERIES_URL}/moments",
        f"{MOMENTS_URL}/main-series",
        f"{URL}/main_series",
    ],
)
def test_addresses_that_look_like_a_part_are_404(
    new_client: NewClient, path: str
) -> None:
    response = new_client(None).get(path, follow_redirects=False)

    assert (response.status_code, response.json()) == (404, {"detail": NOT_FOUND})


def test_undecodable_identifier_is_404(new_client: NewClient) -> None:
    response = new_client(None).get("/indicators/%FF%FE")

    assert (response.status_code, response.json()) == (404, {"detail": NOT_FOUND})


def test_other_addresses_keep_their_own_errors(new_client: NewClient) -> None:
    client = new_client(None)

    assert client.get("/indicatorsx").json() == {"detail": "Not Found"}
    assert client.post("/health").json() == {"detail": "Method Not Allowed"}


INVALID_QUERIES = [
    *(
        pytest.param("unemployment-rate", f"from={text}", WRONG_MONTH, id=name)
        for name, text in {
            "case 12 month 13": "2008-13",
            "case 12 month 00": "2008-00",
            "case 13": "0000-01",
            "case 14 quarter": "2008-Q3",
            "case 15 word": "julio",
            "case 15 one digit": "2008-7",
            "case 15 day": "2008-07-15",
            "case 15 arabic digits": quote("٢٠٠٨-٠٧"),
            "case 15 fullwidth digits": quote("２００８-０７"),
            "case 15 superscript": quote("200²-07"),
            "case 18": quote(SQL_INJECTION),
            "space": "%20",
            "final line break": "2008-07%0A",
            "null byte": "2008-07%00",
            "not UTF-8": "%FF",
            "negative": "-2008-07",
            "five digits": "12008-07",
            "very long": "9" * 50_000,
        }.items()
    ),
    *(
        pytest.param("gdp", f"to={text}", WRONG_QUARTER, id=name)
        for name, text in {
            "case 12 quarter 5": "2008-Q5",
            "quarter 0": "2008-Q0",
            "case 13 Q": "0000-Q1",
            "case 14 month": "2008-07",
            "case 15 lower case": "2008-q3",
            "case 18 Q": quote(SQL_INJECTION),
        }.items()
    ),
    pytest.param(
        "unemployment-rate", "from=2009-01&to=2008-12", WRONG_ORDER, id="case 16"
    ),
    pytest.param("gdp", "from=2009-Q1&to=2008-Q4", WRONG_ORDER, id="case 16 Q"),
    *(
        pytest.param("unemployment-rate", query, detail, id=f"case 17 {query}")
        for query, detail in (
            ("form=2008-07", UNKNOWN_PARAMETER),
            ("From=2008-07", UNKNOWN_PARAMETER),
            ("=2008-07", UNKNOWN_PARAMETER),
            ("from=2008-07&limit=1", UNKNOWN_PARAMETER),
            ("from=2008-01&from=2009-01", REPEATED_OR_EMPTY),
            ("to=2008-01&to=2008-01", REPEATED_OR_EMPTY),
            ("from=", REPEATED_OR_EMPTY),
            ("from", REPEATED_OR_EMPTY),
            ("from=2008-07&to=", REPEATED_OR_EMPTY),
        )
    ),
    # Several errors at once: the first one of the contract.
    pytest.param(
        "unemployment-rate", "x=1&from=&to=2008-13", UNKNOWN_PARAMETER, id="order 1"
    ),
    pytest.param(
        "unemployment-rate", "from=&to=2008-13", REPEATED_OR_EMPTY, id="order 2"
    ),
    pytest.param(
        "unemployment-rate", "from=2009-01&to=2008-13", WRONG_MONTH, id="order 3"
    ),
]


# Case 21: with the database down too, because the database is never asked.
@pytest.mark.parametrize("url", [None, DATABASE_DOWN], ids=["no database", "down"])
@pytest.mark.parametrize(("indicator", "query", "detail"), INVALID_QUERIES)
def test_invalid_parameters_are_422(
    new_client: NewClient, url: str | None, indicator: str, query: str, detail: str
) -> None:
    response = new_client(url).get(f"/indicators/{indicator}?{query}")

    assert response.status_code == 422
    # The whole body: a text, without what was sent.
    assert response.json() == {"detail": detail}


def test_list_with_a_final_slash_is_the_same_list(new_client: NewClient) -> None:
    """A direct answer: a redirect would cost the client a second request."""
    client = new_client(None)

    response = client.get("/indicators/", follow_redirects=False)

    assert response.status_code == 200
    assert response.json() == client.get("/indicators").json()


@pytest.mark.parametrize("path", ["/indicators", "/indicators/"])
@pytest.mark.parametrize("query", ["from=2008-07", "x=1", "x", "=", "from="])
def test_list_takes_no_parameters(new_client: NewClient, path: str, query: str) -> None:
    """Case 17."""
    response = new_client(None).get(f"{path}?{query}")

    assert response.status_code == 422
    assert response.json() == {"detail": UNKNOWN_PARAMETER}


@pytest.mark.parametrize("url", [None, DATABASE_DOWN], ids=["no database", "down"])
@pytest.mark.parametrize("query", ["from=2008-07", "x=1", "x", "=", "from="])
@pytest.mark.parametrize("part", [MOMENTS_URL, MAIN_SERIES_URL])
def test_the_parts_take_no_parameters(
    new_client: NewClient, url: str | None, part: str, query: str
) -> None:
    """With the database down too, because it is never asked."""
    response = new_client(url).get(f"{part}?{query}")

    assert response.status_code == 422
    assert response.json() == {"detail": UNKNOWN_PARAMETER}


@pytest.mark.usefixtures("long_history")
def test_no_input_gives_a_500(client: TestClient) -> None:
    """Every odd text in every place; the client raises unexpected errors."""
    texts = ("", *UNKNOWN_IDS, SQL_INJECTION, "9999-12")
    odd = [quote(text, safe="") for text in texts]
    for text, indicator, name in product(
        odd, ("unemployment-rate", "gdp"), ("from", "to", None)
    ):
        query = f"{text}=1" if name is None else f"{name}={text}"
        response = client.get(f"/indicators/{indicator}?{query}")
        assert response.status_code in (200, 422), (indicator, query[:80])
        assert client.get(f"/indicators?{query}").status_code == 422


@pytest.mark.parametrize(
    "method", ["POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "PROPFIND"]
)
@pytest.mark.parametrize(
    "path",
    [
        "/indicators",
        "/indicators/",
        URL,
        "/indicators/invented",
        f"{URL}?from=2008-13",
        MOMENTS_URL,
        "/indicators/invented/moments",
        f"{MOMENTS_URL}?x=1",
        MAIN_SERIES_URL,
        "/indicators/invented/main-series",
        f"{MAIN_SERIES_URL}?x=1",
    ],
)
def test_other_methods_are_405(new_client: NewClient, method: str, path: str) -> None:
    """Case 19. It goes before the 404 and the 422."""
    response = new_client(None).request(method, path)

    assert response.status_code == 405
    assert response.headers["allow"] == "GET"
    if method != "HEAD":
        assert response.json() == {"detail": NOT_ALLOWED}


def assert_unavailable(client: TestClient, url: str = URL) -> None:
    response = client.get(url)
    assert response.status_code == 503
    assert response.json() == {"detail": UNAVAILABLE}
    # Whatever happens to the database, the process is alive.
    assert client.get("/health").json() == {"status": "ok"}


def assert_all_unavailable(client: TestClient, url: str = URL) -> None:
    """The indicator and its parts need the same series."""
    assert_unavailable(client, url)
    assert_unavailable(client, f"{url}/moments")
    assert_unavailable(client, f"{url}/main-series")


def test_series_not_in_the_database_is_503(client: TestClient) -> None:
    assert_all_unavailable(client)


def test_series_never_downloaded_is_503(
    client: TestClient, clean_engine: Engine
) -> None:
    store(clean_engine, {"2000-01": ("10", None)}, fetched=None)
    assert_all_unavailable(client)


@pytest.mark.parametrize("values", [{}, {"1999-12": ("10", None)}])
def test_no_period_since_2000_is_503(
    client: TestClient, clean_engine: Engine, values: Values
) -> None:
    store(clean_engine, values)
    assert_all_unavailable(client)


@pytest.mark.parametrize("problem", ["missing", "never downloaded", "empty"])
def test_published_change_not_loaded_is_503(
    client: TestClient, clean_engine: Engine, problem: str
) -> None:
    january: Values = {"2026-01": ("100", None)}
    store(clean_engine, january, definition=PRODUCTION)
    if problem != "missing":
        store(
            clean_engine,
            {} if problem == "empty" else january,
            fetched=None if problem == "never downloaded" else NOON,
            definition=PRODUCTION,
            code=published_codes(PRODUCTION)[0],
        )

    assert_all_unavailable(client, "/indicators/industrial-production")


@pytest.mark.parametrize("base", ["0", "-1"])
def test_percent_change_over_a_base_not_above_zero_is_503(
    client: TestClient,
    clean_engine: Engine,
    caplog: pytest.LogCaptureFixture,
    base: str,
) -> None:
    """Even if it is an old month: the change is not defined (rule R4)."""
    store(
        clean_engine,
        {"2020-04": (base, None), "2021-04": ("5", None), "2022-04": ("6", None)},
        definition=HOME_SALES,
    )

    assert_unavailable(client, "/indicators/home-sales")
    assert "home-sales not available: Percent change: the base must be" in caplog.text


# Case 20: a database that is down, and wrong connection strings.
@pytest.mark.parametrize(
    "url",
    [
        None,
        "",
        DATABASE_DOWN,
        "postgresql+psycopg://reader:s3cret@127.0.0.1:port/private_db",
        "reader:s3cret@private_db",
        "unknown://reader:s3cret@127.0.0.1/private_db",
        "postgresql+pg8000://reader:s3cret@127.0.0.1/private_db",
    ],
)
def test_no_usable_database_is_503_and_logs_no_secrets(
    new_client: NewClient,
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
    url: str | None,
) -> None:
    # Windows waits for the whole limit on a closed port; 2 s is the minimum.
    monkeypatch.setattr(database, "CONNECT_TIMEOUT_SECONDS", 2)
    with caplog.at_level(logging.DEBUG, logger="observatorio"):
        client = new_client(url)
        assert_all_unavailable(client)
        assert client.get("/indicators").status_code == 200

    assert "not available" in caplog.text
    for secret in ("s3cret", "reader", "private_db", "127.0.0.1"):
        assert secret not in caplog.text


def test_health_and_list_answer_while_the_database_hangs(
    new_client: NewClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """More stuck requests than threads (40 by default) must not block it."""
    release, stuck = Event(), Semaphore(0)

    def hang(*args: object) -> None:
        stuck.release()
        release.wait(timeout=30)

    monkeypatch.setattr(indicators, "read_series", hang)
    client = new_client(local_test_database_url())
    with ThreadPoolExecutor(50) as pool:
        try:
            for _ in range(45):
                pool.submit(client.get, URL)
            for _ in range(40):
                assert stuck.acquire(timeout=10)
            health = pool.submit(client.get, "/health").result(timeout=5)
            listed = pool.submit(client.get, "/indicators").result(timeout=5)
        finally:
            release.set()

    assert health.status_code == listed.status_code == 200


def test_allowed_origin(new_client: NewClient) -> None:
    client = new_client(None, f"https://example.org, {ORIGIN}")

    response = client.get("/health", headers={"Origin": ORIGIN})

    assert response.headers["access-control-allow-origin"] == ORIGIN
    assert "access-control-allow-credentials" not in response.headers


def test_errors_also_carry_the_cors_header(new_client: NewClient) -> None:
    response = new_client(None, ORIGIN).get(URL, headers={"Origin": ORIGIN})

    assert response.status_code == 503
    assert response.headers["access-control-allow-origin"] == ORIGIN


@pytest.mark.parametrize("allowed", [None, "", ORIGIN, "*", "https://evil.example/"])
def test_other_origins_are_not_allowed(
    new_client: NewClient, allowed: str | None
) -> None:
    response = new_client(None, allowed).get(
        "/health", headers={"Origin": "https://evil.example"}
    )

    assert "access-control-allow-origin" not in response.headers


@pytest.mark.parametrize(("method", "status"), [("GET", 200), ("POST", 400)])
def test_preflight_only_allows_get(
    new_client: NewClient, method: str, status: int
) -> None:
    response = new_client(None, ORIGIN).options(
        URL, headers={"Origin": ORIGIN, "Access-Control-Request-Method": method}
    )

    assert response.status_code == status


# --- OpenAPI ---


def test_openapi_describes_both_answers_and_the_errors_as_they_are(
    new_client: NewClient,
) -> None:
    schema = new_client(None).get("/openapi.json").json()
    paths = {path: item for path, item in schema["paths"].items() if path != "/health"}

    assert list(paths) == [
        "/indicators",
        "/indicators/{id}/moments",
        "/indicators/{id}/main-series",
        "/indicators/{id}",
        "/front-page",
        "/situation",
    ]
    assert all(list(item) == ["get"] for item in paths.values())
    listed, moments, main_series, one, *_ = (item["get"] for item in paths.values())
    assert list(listed["responses"]) == ["200", "422"]
    assert list(one["responses"]) == ["200", "404", "422", "503"]
    assert [p["name"] for p in one["parameters"]] == ["id", "from", "to"]
    assert one["parameters"][0]["schema"]["enum"] == [d.id for d in DEFINITIONS]
    for part in (moments, main_series):
        assert list(part["responses"]) == ["200", "404", "422", "503"]
        assert [p["name"] for p in part["parameters"]] == ["id"]
    for operation in (one, moments, main_series):
        content = operation["responses"]["200"]["content"]["application/json"]
        assert content["schema"]["discriminator"]["propertyName"] == "frequency"

    def details(operation: dict[str, Any]) -> dict[str, list[str]]:
        found = {}
        for code in ("404", "422", "503"):
            content = operation["responses"][code]["content"]["application/json"]
            assert content["schema"] == {"$ref": "#/components/schemas/ErrorResponse"}
            found[code] = [e["value"]["detail"] for e in content["examples"].values()]
        return found

    assert details(main_series) == details(moments)
    assert details(moments) == {
        "404": [NOT_FOUND],
        "422": [UNKNOWN_PARAMETER],
        "503": [UNAVAILABLE],
    }
    assert details(one) == {
        "404": [NOT_FOUND],
        "422": [
            UNKNOWN_PARAMETER,
            REPEATED_OR_EMPTY,
            WRONG_MONTH,
            WRONG_QUARTER,
            WRONG_ORDER,
        ],
        "503": [UNAVAILABLE],
    }
    schemas = schema["components"]["schemas"]
    assert schemas["ErrorResponse"]["properties"]["detail"]["type"] == "string"
    # The automatic error of FastAPI, with its list, is nowhere.
    assert "HTTPValidationError" not in json.dumps(schema)
    # A GET never gives 405: it is explained in the description.
    assert NOT_ALLOWED in listed["description"]
    assert NOT_ALLOWED in one["description"]
    assert NOT_ALLOWED in moments["description"]
    assert NOT_ALLOWED in main_series["description"]
