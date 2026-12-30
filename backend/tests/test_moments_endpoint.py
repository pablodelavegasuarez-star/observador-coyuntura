"""GET /indicators/{id}/moments against the test database.

Contract: docs/api/contrato-indicadores.md. All the data is made up. "Case n"
is the row n of the list of cases given by Pablo on 2026-12-30; the rules are in
test_analytics_moments.py, and the wrong requests in test_indicators_endpoint.py.
"""

from collections.abc import Iterator
from typing import Any

import pytest
from conftest import local_test_database_url
from contract_helpers import load
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from test_indicators_endpoint import (
    GDP,
    HOME_SALES,
    UNAVAILABLE,
    UNEMPLOYMENT,
    Values,
    periods,
    published_codes,
    rows,
    store,
)

from observatorio.analytics.series import Frequency
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.indicators import BY_ID
from observatorio.api.main import create_app
from observatorio.storage.database import DATABASE_URL_VARIABLE

CONFIDENCE = BY_ID["consumer-confidence"]
CRISES = {
    Frequency.MONTHLY: ["2008-06", "2010-12", "2019-12"],
    Frequency.QUARTERLY: ["2008-Q2", "2010-Q4", "2019-Q4"],
}


@pytest.fixture
def client(
    clean_engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> Iterator[TestClient]:
    """An unexpected error is raised in the test, not answered with a 500."""
    monkeypatch.setenv(DATABASE_URL_VARIABLE, local_test_database_url())
    with TestClient(create_app()) as started:
        yield started


def store_all(engine: Engine, definition: Definition, values: Values) -> None:
    """The level, and its published changes with any figure."""
    store(engine, values, definition=definition)
    for code in published_codes(definition):
        changes: Values = dict.fromkeys(values, ("0.1", None))
        store(engine, changes, definition=definition, code=code)


def read(client: TestClient, definition: Definition) -> dict[str, Any]:
    response = client.get(f"/indicators/{definition.id}/moments")
    assert response.status_code == 200, response.text
    body: dict[str, Any] = response.json()
    return body


def moment(period: str, value: float | None, difference: float | None) -> object:
    return {"period": period, "value": value, "difference": difference}


@pytest.mark.parametrize(
    ("name", "indicator"),
    [
        ("moments-monthly.fictitious.json", "indicator-monthly.fictitious.json"),
        ("moments-quarterly.fictitious.json", "indicator-quarterly.fictitious.json"),
        (
            "moments-averages.fictitious.json",
            "indicator-change-not-calculated.fictitious.json",
        ),
    ],
)
def test_example_of_the_contract(
    client: TestClient, clean_engine: Engine, name: str, indicator: str
) -> None:
    source = load(indicator)
    definition = BY_ID[source["id"]]
    store_all(clean_engine, definition, rows(source))

    assert read(client, definition) == load(name)


@pytest.mark.parametrize("definition", DEFINITIONS, ids=lambda d: d.id)
def test_every_indicator_agrees_with_its_own_answer(
    client: TestClient, clean_engine: Engine, definition: Definition
) -> None:
    """Cases 1, 2, 3 and 17."""
    is_monthly = definition.frequency is Frequency.MONTHLY
    first, start, end = (
        ("1999-01", "2000-01", "2026-10")
        if is_monthly
        else ("1999-Q1", "2000-Q1", "2026-Q3")
    )
    if definition is HOME_SALES:
        first, start = "2007-01", "2007-12"
    every = periods(definition, first, end)
    values: Values = {
        p: (f"{100 + i * 37 % 50}.{i % 10}{i % 7}", None) for i, p in enumerate(every)
    }
    store_all(clean_engine, definition, values)

    body = read(client, definition)
    one = client.get(f"/indicators/{definition.id}").json()

    assert body["basis"] == one["comparison_basis"]
    assert body["difference_unit"] == definition.change_unit
    for key in ("id", "frequency", "unit", "level_decimals", "change_decimals"):
        assert body[key] == one[key]
    assert [m["period"] for m in body["moments"]] == periods(definition, start, end)[
        :-1
    ]
    by_period = {m["period"]: m for m in body["moments"]}
    crises = CRISES[definition.frequency]
    assert [c["point_reference_period"] for c in one["comparisons"]] == crises
    for period, comparison in zip(crises, one["comparisons"], strict=True):
        result = comparison[body["basis"]]
        assert result["unit"] == body["difference_unit"]
        assert body["current"] == {"period": end, "value": result["current"]}
        assert by_period[period] == moment(
            period, result["reference"], result["difference"]
        )
    if definition is HOME_SALES:
        return
    assert (body["minimum"], body["maximum"]) == (
        one["history_minimum"],
        one["history_maximum"],
    )
    change = one["yearly_change"]
    if change is not None and change["calculated"]:
        a_year_ago = "2025-10" if is_monthly else "2025-Q3"
        assert by_period[a_year_ago]["difference"] == change["value"]


def test_quarterly_answer_has_no_months(
    client: TestClient, clean_engine: Engine
) -> None:
    """Case 3."""
    store_all(
        clean_engine,
        GDP,
        {
            "2025-Q4": ("100", None),
            "2026-Q1": ("125", None),
            "2026-Q2": ("110", None),
        },
    )

    body = read(client, GDP)

    assert body["frequency"] == "Q"
    assert body["current"] == {"period": "2026-Q2", "value": 110}
    assert body["highest"] == {"period": "2026-Q1", "is_current": False}
    assert body["moments"] == [
        moment("2025-Q4", 100, 10.0),
        moment("2026-Q1", 125, -12.0),
    ]


def test_records_follow_the_visible_values(
    client: TestClient, clean_engine: Engine
) -> None:
    """The highest looks like 12.5 twice, and now like 12.5 too: cases 4 and 6."""
    store(
        clean_engine,
        {
            "2026-01": ("12.52", None),
            "2026-02": ("12.48", None),
            "2026-03": ("9", None),
            "2026-04": ("12.54", None),
        },
    )

    body = read(client, UNEMPLOYMENT)

    assert body["highest"] == {"period": "2026-02", "is_current": False}
    assert body["maximum"] == 12.5


def test_current_record(client: TestClient, clean_engine: Engine) -> None:
    """Case 5."""
    store(clean_engine, {"2026-01": ("9", None), "2026-02": ("9.1", None)})

    body = read(client, UNEMPLOYMENT)

    assert body["highest"] == {"period": "2026-02", "is_current": True}
    assert body["lowest"] == {"period": "2026-01", "is_current": False}


def test_empty_and_missing_periods(client: TestClient, clean_engine: Engine) -> None:
    """Cases 7 and 8."""
    store(
        clean_engine,
        {
            "2026-01": ("10", None),
            "2026-02": (None, None),
            "2026-04": ("12", None),
            "2026-05": (None, None),
        },
    )

    body = read(client, UNEMPLOYMENT)

    assert body["current"] == {"period": "2026-05", "value": None}
    assert body["moments"] == [
        moment("2026-01", 10.0, None),
        moment("2026-02", None, None),
        moment("2026-03", None, None),
        moment("2026-04", 12.0, None),
    ]
    assert body["highest"] == {"period": "2026-04", "is_current": False}
    assert body["lowest"] == {"period": "2026-01", "is_current": False}


@pytest.mark.parametrize(
    ("empty", "without", "current"),
    [("2008-06", 12, 100), ("2010-01", 11, None)],
    ids=["case 9", "case 10"],
)
def test_home_sales_with_an_empty_month(
    client: TestClient,
    clean_engine: Engine,
    empty: str,
    without: int,
    current: float | None,
) -> None:
    every = periods(HOME_SALES, "2007-01", "2010-12")
    values: Values = dict.fromkeys(every, ("100", None))
    store(clean_engine, values | {empty: (None, None)}, definition=HOME_SALES)

    body = read(client, HOME_SALES)

    assert body["basis"] == "average"
    assert body["moments"][0]["period"] == "2007-12"
    start = [m["period"] for m in body["moments"]].index(empty)
    empties = [i for i, m in enumerate(body["moments"]) if m["value"] is None]
    assert empties == list(range(start, start + without))
    assert body["current"] == {"period": "2010-12", "value": current}
    if current is None:
        assert {m["difference"] for m in body["moments"]} == {None}


def test_signs_and_zero(client: TestClient, clean_engine: Engine) -> None:
    """Cases 11, 12 and 13."""
    store(
        clean_engine,
        {
            "2026-01": ("-20.5", None),
            "2026-02": ("3.2", None),
            # Now minus this one is -0.04: 0, and never minus zero.
            "2026-03": ("-4.00", None),
            # -4.5 and -4.0 on the screen, but the exact difference is 0.41.
            "2026-04": ("-4.45", None),
            "2026-05": ("-4.04", None),
        },
        definition=CONFIDENCE,
    )

    text = client.get("/indicators/consumer-confidence/moments").text
    body = read(client, CONFIDENCE)

    assert "-0.0" not in text
    assert body["moments"] == [
        moment("2026-01", -20.5, 16.5),
        moment("2026-02", 3.2, -7.2),
        moment("2026-03", -4.0, 0.0),
        moment("2026-04", -4.5, 0.4),
    ]
    assert body["lowest"] == {"period": "2026-01", "is_current": False}
    assert body["highest"] == {"period": "2026-02", "is_current": False}


@pytest.mark.parametrize(
    ("definition", "last"),
    [(UNEMPLOYMENT, "2007-01"), (HOME_SALES, "2007-12")],
    ids=["one period", "one average"],
)
def test_nothing_to_compare_with(
    client: TestClient,
    clean_engine: Engine,
    definition: Definition,
    last: str,
) -> None:
    """Case 14."""
    every = periods(definition, "2007-01", last)
    store(clean_engine, dict.fromkeys(every, ("5", None)), definition=definition)

    body = read(client, definition)

    assert body["current"] == {"period": last, "value": 5}
    assert body["moments"] == []
    assert body["highest"] is None and body["lowest"] is None
    assert body["minimum"] == body["maximum"] == 5


@pytest.mark.parametrize("base", ["0", "-1"])
def test_percent_over_a_base_not_above_zero_is_503(
    client: TestClient,
    clean_engine: Engine,
    caplog: pytest.LogCaptureFixture,
    base: str,
) -> None:
    """Case 15."""
    store_all(
        clean_engine,
        GDP,
        {
            "2025-Q4": (base, None),
            "2026-Q1": ("5", None),
        },
    )

    response = client.get("/indicators/gdp/moments")

    assert (response.status_code, response.json()) == (503, {"detail": UNAVAILABLE})
    assert "gdp not available: Percent change: the base must be" in caplog.text


def test_a_month_at_zero_does_not_stop_the_averages(
    client: TestClient, clean_engine: Engine
) -> None:
    """The average is above zero, so its difference is defined."""
    every = periods(HOME_SALES, "2007-01", "2008-12")
    values: Values = dict.fromkeys(every, ("120", None))
    store(clean_engine, values | {"2007-01": ("0", None)}, definition=HOME_SALES)

    # The month against the same month of the year before is not.
    assert client.get("/indicators/home-sales").status_code == 503
    assert read(client, HOME_SALES)["moments"][0] == moment("2007-12", 110, 9.1)
