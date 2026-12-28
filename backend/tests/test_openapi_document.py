"""The OpenAPI document in the repository is the one of the API (ADR-016)."""

import pytest

from observatorio.api.main import create_app
from observatorio.api.openapi import OPENAPI_FILE, render_openapi
from observatorio.storage.database import DATABASE_URL_VARIABLE


def test_saved_document_matches_the_api(monkeypatch: pytest.MonkeyPatch) -> None:
    # Without a database on purpose: the document must not need one.
    monkeypatch.delenv(DATABASE_URL_VARIABLE, raising=False)

    matches = OPENAPI_FILE.read_text(encoding="utf-8") == render_openapi(create_app())

    # A plain boolean: pytest would print the whole document otherwise.
    assert matches, (
        "docs/api/openapi.json does not match the API. Run "
        "'uv run python -m observatorio.api.openapi' in backend/, and then "
        "'npm run api-types' in frontend/."
    )
