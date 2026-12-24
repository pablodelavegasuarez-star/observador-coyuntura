import pytest
from conftest import local_test_database_url
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from observatorio.api.main import app, create_app
from observatorio.storage.database import DATABASE_URL_VARIABLE

client = TestClient(app)


def test_health_returns_ok() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_health_answers_when_the_tables_are_missing(
    empty_database: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A database without migrations: the data is a 503, the process is fine."""
    monkeypatch.setenv(DATABASE_URL_VARIABLE, local_test_database_url())
    with TestClient(create_app()) as unmigrated:
        assert unmigrated.get("/indicators/unemployment-rate").status_code == 503
        assert unmigrated.get("/health").status_code == 200
