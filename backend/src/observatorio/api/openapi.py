"""Write the OpenAPI document of the API to docs/api/openapi.json.

The frontend types are generated from that file (ADR-016). It needs neither
the database nor the network: FastAPI builds the document from the code.

    uv run python -m observatorio.api.openapi
"""

import json
from pathlib import Path

from fastapi import FastAPI

from observatorio.api.main import create_app

OPENAPI_FILE = Path(__file__).resolve().parents[4] / "docs" / "api" / "openapi.json"


def render_openapi(app: FastAPI) -> str:
    """The document as text, always the same for the same API."""
    return json.dumps(app.openapi(), ensure_ascii=False, indent=2) + "\n"


def main() -> None:
    # The file is written here and not with ">", which on Windows would change
    # the encoding and the line endings.
    OPENAPI_FILE.write_text(
        render_openapi(create_app()), encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    main()
