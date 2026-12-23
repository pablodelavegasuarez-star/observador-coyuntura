"""The shared examples follow the contract of the unemployment rate.

Contract: docs/api/contrato-tasa-de-paro.md. The examples are made-up data and
the frontend tests read the same files.
"""

import json
from collections.abc import Iterator
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any

import pytest
from analytics_helpers import monthly
from pydantic import ValidationError

from observatorio.analytics.changes import ChangeUnit, monthly_change, yearly_change
from observatorio.analytics.episodes import EPISODES
from observatorio.analytics.percentiles import percentile
from observatorio.analytics.series import Frequency, shift_months
from observatorio.api.unemployment_rate import ErrorResponse, UnemploymentRateResponse

EXAMPLES = Path(__file__).resolve().parents[2] / "docs" / "api" / "examples"
COMPLETE = "unemployment-rate.fictitious.json"
NO_DATA = "unemployment-rate-no-data.fictitious.json"

FieldPath = tuple[str | int, ...]


def load(name: str) -> dict[str, Any]:
    document: dict[str, Any] = json.loads((EXAMPLES / name).read_text(encoding="utf-8"))
    return document


def validate(document: object) -> UnemploymentRateResponse:
    return UnemploymentRateResponse.model_validate_json(json.dumps(document))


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


OBJECTS = list(objects(load(COMPLETE)))
FIELDS = [(*path, key) for path in OBJECTS for key in at(load(COMPLETE), path)]


def rounded(value: Decimal | None) -> float | None:
    if value is None:
        return None
    return float(value.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


@pytest.mark.parametrize("name", [COMPLETE, NO_DATA])
def test_example_follows_the_contract(name: str) -> None:
    document = load(name)

    # Writing it back gives the same JSON: nothing was converted or dropped.
    assert validate(document).model_dump(mode="json") == document


@pytest.mark.parametrize("path", FIELDS, ids=str)
def test_missing_field_is_rejected(path: FieldPath) -> None:
    document = load(COMPLETE)
    del at(document, path[:-1])[path[-1]]

    with pytest.raises(ValidationError, match="missing"):
        validate(document)


@pytest.mark.parametrize("path", OBJECTS, ids=str)
def test_unknown_field_is_rejected(path: FieldPath) -> None:
    document = load(COMPLETE)
    at(document, path)["unknown"] = "x"

    with pytest.raises(ValidationError, match="extra_forbidden"):
        validate(document)


@pytest.mark.parametrize("path", FIELDS, ids=str)
def test_wrong_type_is_rejected(path: FieldPath) -> None:
    document = load(COMPLETE)
    parent = at(document, path[:-1])
    current = parent[path[-1]]
    # A number or a boolean as text; anything else as a number.
    is_scalar = isinstance(current, int | float)
    parent[path[-1]] = json.dumps(current) if is_scalar else 1

    with pytest.raises(ValidationError):
        validate(document)


@pytest.mark.parametrize(
    ("path", "value"),
    [
        (("latest", "period"), "2026-10-01"),
        (("latest", "period"), "2026-13"),
        (("latest", "value"), 10.25),
        (("percentile",), 100.1),
        (("series",), []),
        (("source", "updated_on"), "2026-12-02T11:00:00+01:00"),
        (("source", "fetched_on"), None),
        (("monthly_change", "calculated"), False),
        (("monthly_change", "calculated"), 1),
    ],
)
def test_wrong_value_is_rejected(path: FieldPath, value: object) -> None:
    document = load(COMPLETE)
    at(document, path[:-1])[path[-1]] = value

    with pytest.raises(ValidationError):
        validate(document)


@pytest.mark.parametrize("name", [COMPLETE, NO_DATA])
def test_example_figures_match_the_calculations(name: str) -> None:
    example = validate(load(name))
    series = monthly(
        {
            item.period: None if item.value is None else str(item.value)
            for item in example.series
        }
    )
    periods = [observation.period for observation in series.observations]

    assert example.series[0].period == "2000-01"
    assert periods == [shift_months(periods[0], i) for i in range(len(periods))]
    assert example.latest == example.series[-1]
    points = ChangeUnit.POINTS
    assert example.monthly_change.value == rounded(
        monthly_change(series, points).observations[-1].value
    )
    assert example.yearly_change.value == rounded(
        yearly_change(series, points).observations[-1].value
    )
    assert example.percentile == rounded(percentile(series))


@pytest.mark.parametrize("name", [COMPLETE, NO_DATA])
def test_example_episodes_match_the_specification(name: str) -> None:
    expected = []
    for episode in EPISODES:
        months = episode.recession_periods(Frequency.MONTHLY)
        expected.append((episode.label, f"{months[0]:%Y-%m}", f"{months[-1]:%Y-%m}"))

    assert [
        (e.label, e.first_month, e.last_month) for e in validate(load(name)).episodes
    ] == expected


def test_no_data_example_covers_every_empty_value() -> None:
    example = validate(load(NO_DATA))

    assert example.latest.value is None
    assert example.monthly_change.value is None
    assert example.yearly_change.value is None
    assert example.percentile is None
    assert example.source.updated_on is None
    # A month in the middle is empty too, not only the last one.
    assert any(item.value is None for item in example.series[:-1])


def test_complete_example_has_data_everywhere() -> None:
    example = validate(load(COMPLETE))

    assert all(item.value is not None for item in example.series)
    assert example.percentile is not None


def test_error_body() -> None:
    body = '{"detail": "Los datos no están disponibles en este momento."}'

    assert ErrorResponse.model_validate_json(body).detail
    with pytest.raises(ValidationError):
        ErrorResponse.model_validate_json('{"detail": "x", "cause": "y"}')
