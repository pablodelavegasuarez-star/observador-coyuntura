"""GET /indicators/unemployment-rate against the test database.

Contract: docs/api/contrato-tasa-de-paro.md. All the data is made up.
"""

import json
import logging
from collections.abc import Callable, Iterator
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from datetime import UTC, date, datetime
from decimal import Decimal
from pathlib import Path
from threading import Event, Semaphore
from typing import Any

import pytest
from conftest import local_test_database_url
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from observatorio.api import indicators
from observatorio.api.indicators import SOURCE_CODE
from observatorio.api.main import create_app
from observatorio.storage import database
from observatorio.storage.database import DATABASE_URL_VARIABLE
from observatorio.storage.models import Observation, Series

EXAMPLES = Path(__file__).resolve().parents[2] / "docs" / "api" / "examples"
URL = "/indicators/unemployment-rate"
UNAVAILABLE = {"detail": "Los datos no están disponibles en este momento."}
NOON = datetime(2026, 12, 2, 11, 0, tzinfo=UTC)
ORIGIN = "http://localhost:5173"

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
    return new_client(local_test_database_url())


def store(
    engine: Engine,
    values: Values,
    updated: datetime | None = NOON,
    fetched: datetime | None = NOON,
) -> None:
    """Store {"2026-10": (value, flag)} as the unemployment rate series."""
    with Session(engine) as session, session.begin():
        series = Series(
            source="eurostat",
            source_code=SOURCE_CODE,
            frequency="M",
            source_updated_at=updated,
            last_fetched_at=fetched,
        )
        session.add(series)
        session.flush()
        session.add_all(
            Observation(
                series_id=series.id,
                period=date.fromisoformat(f"{month}-01"),
                value=None if value is None else Decimal(value),
                source_flag=flag,
                fetched_at=NOON,
            )
            for month, (value, flag) in values.items()
        )


def example(name: str) -> tuple[dict[str, Any], Values]:
    """A shared example and the rows that should produce it."""
    document = json.loads((EXAMPLES / name).read_text(encoding="utf-8"))
    values = {
        item["period"]: (
            None if item["value"] is None else str(item["value"]),
            item["flag"],
        )
        for item in document["series"]
    }
    return document, values


def noon_utc(day: str | None) -> datetime | None:
    if day is None:
        return None
    return datetime.fromisoformat(f"{day}T12:00:00+00:00")


@pytest.mark.parametrize(
    "name",
    [
        "unemployment-rate.fictitious.json",
        "unemployment-rate-no-data.fictitious.json",
    ],
)
def test_full_answer_is_the_example_of_the_contract(
    client: TestClient, clean_engine: Engine, name: str
) -> None:
    document, values = example(name)
    source = document["source"]
    store(
        clean_engine,
        values,
        noon_utc(source["updated_on"]),
        noon_utc(source["fetched_on"]),
    )

    response = client.get(URL)

    assert response.status_code == 200
    assert response.json() == document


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


@pytest.mark.parametrize("path", ["/indicators/gdp", "/indicators/a/b", f"{URL}/"])
def test_unknown_indicator_is_404(new_client: NewClient, path: str) -> None:
    response = new_client(None).get(path)

    assert response.status_code == 404
    assert response.json() == {"detail": "Indicador no encontrado."}


def assert_unavailable(client: TestClient) -> None:
    response = client.get(URL)
    assert response.status_code == 503
    assert response.json() == UNAVAILABLE
    # Whatever happens to the database, the process is alive.
    assert client.get("/health").json() == {"status": "ok"}


def test_series_not_in_the_database_is_503(client: TestClient) -> None:
    assert_unavailable(client)


def test_series_never_downloaded_is_503(
    client: TestClient, clean_engine: Engine
) -> None:
    store(clean_engine, {"2000-01": ("10", None)}, fetched=None)
    assert_unavailable(client)


@pytest.mark.parametrize("values", [{}, {"1999-12": ("10", None)}])
def test_no_period_since_2000_is_503(
    client: TestClient, clean_engine: Engine, values: Values
) -> None:
    store(clean_engine, values)
    assert_unavailable(client)


# Nothing listens on port 1. The others are wrong connection strings.
@pytest.mark.parametrize(
    "url",
    [
        None,
        "",
        "postgresql+psycopg://reader:s3cret@127.0.0.1:1/private_db",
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
        assert_unavailable(new_client(url))

    assert "not available" in caplog.text
    for secret in ("s3cret", "reader", "private_db", "127.0.0.1"):
        assert secret not in caplog.text


def test_health_answers_while_the_database_hangs(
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
        finally:
            release.set()

    assert health.status_code == 200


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
def test_only_get_is_allowed(new_client: NewClient, method: str, status: int) -> None:
    response = new_client(None, ORIGIN).options(
        URL, headers={"Origin": ORIGIN, "Access-Control-Request-Method": method}
    )

    assert response.status_code == status
