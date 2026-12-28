"""Read the shared examples of the API contracts and walk through them."""

import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any

DOCS = Path(__file__).resolve().parents[2] / "docs"
API_DOCS = DOCS / "api"

FieldPath = tuple[str | int, ...]


def load(name: str) -> dict[str, Any]:
    text = (API_DOCS / "examples" / name).read_text(encoding="utf-8")
    document: dict[str, Any] = json.loads(text)
    return document


def table(document: str, first_header: str) -> list[list[str]]:
    """Rows of the Markdown table whose first column has that header."""
    lines = document.splitlines()
    start = next(i for i, x in enumerate(lines) if x.startswith(f"| {first_header} |"))
    rows = []
    for line in lines[start + 2 :]:
        if not line.startswith("|"):
            break
        rows.append([cell.strip().strip("`") for cell in line.strip("|").split("|")])
    return rows


def objects(node: object, path: FieldPath = ()) -> Iterator[FieldPath]:
    """Path of every object; only the first item of each list."""
    if isinstance(node, dict):
        yield path
        for key, child in node.items():
            yield from objects(child, (*path, key))
    elif isinstance(node, list) and node:
        yield from objects(node[0], (*path, 0))


def at(document: dict[str, Any], path: FieldPath) -> dict[str | int, Any]:
    """The object found by following the path."""
    node: Any = document
    for step in path:
        node = node[step]
    assert isinstance(node, dict)
    return node
