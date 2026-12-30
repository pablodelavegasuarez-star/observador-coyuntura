"""The models, the shared examples and the tables of the contract agree.

Contract: docs/api/contrato-indicadores.md. The examples are made-up data.
"""

import json
import re
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from typing import Any, get_args

import pytest
from contract_helpers import API_DOCS, FieldPath, at, load, objects, table
from pydantic import TypeAdapter, ValidationError

from observatorio.analytics.changes import (
    ChangeUnit,
    monthly_change,
    quarterly_change,
    yearly_change,
)
from observatorio.analytics.episodes import (
    EPISODES,
    Comparison,
    compare_averages,
    compare_points,
)
from observatorio.analytics.moments import ComparisonBasis, compare_moments
from observatorio.analytics.percentiles import percentile
from observatorio.analytics.series import Frequency, Observation, Series, shift_months
from observatorio.api.definitions import (
    DEFINITIONS,
    ChangeOrigin,
    Definition,
    Published,
)
from observatorio.api.indicator_models import (
    ErrorResponse,
    IndicatorId,
    IndicatorListResponse,
    IndicatorResponse,
    MonthlyIndicatorResponse,
    QuarterlyIndicatorResponse,
)
from observatorio.api.moments_models import (
    MomentsResponse,
    MonthlyMomentsResponse,
    QuarterlyMomentsResponse,
)
from observatorio.api.texts import TEXTS
from observatorio.ingestion.catalogue import load_catalogue

MONTHLY = "indicator-monthly.fictitious.json"
QUARTERLY = "indicator-quarterly.fictitious.json"
NOT_CALCULATED = "indicator-change-not-calculated.fictitious.json"
LIST = "indicator-list.fictitious.json"
INDICATORS = [MONTHLY, QUARTERLY, NOT_CALCULATED]
# Each one compares the periods of the example of the same indicator.
MOMENTS = {
    "moments-monthly.fictitious.json": MONTHLY,
    "moments-quarterly.fictitious.json": QUARTERLY,
    "moments-averages.fictitious.json": NOT_CALCULATED,
}

ADAPTER: TypeAdapter[MonthlyIndicatorResponse | QuarterlyIndicatorResponse] = (
    TypeAdapter(IndicatorResponse)
)
MOMENTS_ADAPTER: TypeAdapter[MonthlyMomentsResponse | QuarterlyMomentsResponse] = (
    TypeAdapter(MomentsResponse)
)
CONTRACT = (API_DOCS / "contrato-indicadores.md").read_text(encoding="utf-8")

EXAMPLE_OBJECTS = [(n, path) for n in INDICATORS for path in objects(load(n))]
EXAMPLE_FIELDS = [
    (name, (*path, key))
    for name, path in EXAMPLE_OBJECTS
    for key in at(load(name), path)
]


def validate(
    document: object,
) -> MonthlyIndicatorResponse | QuarterlyIndicatorResponse:
    return ADAPTER.validate_json(json.dumps(document))


def contract_table(first_header: str) -> list[list[str]]:
    return table(CONTRACT, first_header)


def rounded(value: Decimal | None, decimals: int = 1) -> Decimal | None:
    if value is None:
        return None
    return value.quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP)


def exact(value: float | None) -> Decimal | None:
    """The decimal written in the JSON; equal to rounded() if they match."""
    return None if value is None else Decimal(str(value))


def period_text(period: date, frequency: Frequency) -> str:
    if frequency is Frequency.MONTHLY:
        return f"{period:%Y-%m}"
    return f"{period.year}-Q{(period.month + 2) // 3}"


def period_date(text: str) -> date:
    year, rest = text.split("-")
    month = int(rest[1]) * 3 - 2 if rest.startswith("Q") else int(rest)
    return date(int(year), month, 1)


def series_of(document: dict[str, Any]) -> Series:
    return Series(
        Frequency(document["frequency"]),
        tuple(
            Observation(period_date(item["period"]), exact(item["value"]))
            for item in document["series"]
        ),
    )


# --- The models ---


@pytest.mark.parametrize("name", INDICATORS)
def test_example_follows_the_contract(name: str) -> None:
    document = load(name)

    # Writing it back gives the same JSON: nothing was converted or dropped.
    assert validate(document).model_dump(mode="json") == document


@pytest.mark.parametrize("name", MOMENTS)
def test_moments_example_follows_the_contract(name: str) -> None:
    document = load(name)

    answer = MOMENTS_ADAPTER.validate_json(json.dumps(document))
    assert answer.model_dump(mode="json") == document


@pytest.mark.parametrize("change", ["missing", "unknown"])
@pytest.mark.parametrize(
    ("name", "path"),
    [(name, path) for name in MOMENTS for path in objects(load(name))],
    ids=str,
)
def test_moments_reject_a_missing_or_unknown_field(
    name: str, path: FieldPath, change: str
) -> None:
    document = load(name)
    node = at(document, path)
    if change == "missing":
        del node[next(iter(node))]
    else:
        node["unknown"] = "x"

    with pytest.raises(ValidationError):
        MOMENTS_ADAPTER.validate_json(json.dumps(document))


@pytest.mark.parametrize(
    ("name", "field", "value"),
    [
        ("moments-monthly.fictitious.json", "period", "2000-Q1"),
        ("moments-quarterly.fictitious.json", "period", "2000-01"),
        ("moments-monthly.fictitious.json", "value", 10.25),
        ("moments-averages.fictitious.json", "value", 10.5),
        ("moments-monthly.fictitious.json", "difference", 0.25),
    ],
)
def test_moments_reject_a_wrong_value(name: str, field: str, value: object) -> None:
    document = load(name)
    document["moments"][0][field] = value

    with pytest.raises(ValidationError):
        MOMENTS_ADAPTER.validate_json(json.dumps(document))


def test_list_example_follows_the_contract() -> None:
    document = load(LIST)

    answer = IndicatorListResponse.model_validate_json(json.dumps(document))
    assert answer.model_dump(mode="json") == document


@pytest.mark.parametrize(("name", "path"), EXAMPLE_FIELDS, ids=str)
def test_missing_field_is_rejected(name: str, path: FieldPath) -> None:
    document = load(name)
    del at(document, path[:-1])[path[-1]]

    # Without "frequency" there is no way to choose the shape.
    error = "union_tag_not_found" if path == ("frequency",) else "missing"
    with pytest.raises(ValidationError, match=error):
        validate(document)


@pytest.mark.parametrize(("name", "path"), EXAMPLE_OBJECTS, ids=str)
def test_unknown_field_is_rejected(name: str, path: FieldPath) -> None:
    document = load(name)
    at(document, path)["unknown"] = "x"

    with pytest.raises(ValidationError, match="extra_forbidden"):
        validate(document)


@pytest.mark.parametrize("change", ["missing", "unknown"])
def test_list_rejects_a_missing_or_unknown_field(change: str) -> None:
    document = load(LIST)
    if change == "missing":
        del document["indicators"][0]["breakdown_of"]
    else:
        document["indicators"][0]["unknown"] = "x"

    with pytest.raises(ValidationError):
        IndicatorListResponse.model_validate_json(json.dumps(document))


@pytest.mark.parametrize(
    ("name", "path", "value"),
    [
        # A period in the format of the other frequency, or impossible.
        (MONTHLY, ("latest", "period"), "2026-Q3"),
        (MONTHLY, ("latest", "period"), "2026-13"),
        (MONTHLY, ("latest", "period"), "2026-10-01"),
        (MONTHLY, ("series", 0, "period"), "2000-Q1"),
        (MONTHLY, ("episodes", 0, "first_month"), "2008-Q3"),
        (MONTHLY, ("comparisons", 0, "point_reference_period"), "2008-Q2"),
        (MONTHLY, ("comparisons", 0, "point_reference_period"), None),
        (NOT_CALCULATED, ("late_start",), "2007-Q1"),
        (QUARTERLY, ("latest", "period"), "2026-07"),
        (QUARTERLY, ("latest", "period"), "2026-Q5"),
        (QUARTERLY, ("series", 0, "period"), "2000-01"),
        (QUARTERLY, ("episodes", 0, "first_quarter"), "2008-07"),
        (QUARTERLY, ("late_start",), "2007-01"),
        (QUARTERLY, ("comparisons", 0, "point_reference_period"), "2008-06"),
        # More decimals than the indicator shows.
        (MONTHLY, ("latest", "value"), 10.25),
        (MONTHLY, ("yearly_change", "value"), 0.25),
        (MONTHLY, ("comparisons", 0, "average", "reference"), 10.25),
        (QUARTERLY, ("series", 0, "value"), 100000.5),
        (QUARTERLY, ("comparisons", 0, "point", "current"), 100000.5),
        (QUARTERLY, ("comparisons", 0, "point", "difference"), 0.25),
        (MONTHLY, ("history_minimum",), 7.95),
        (MONTHLY, ("history_maximum",), 26.45),
        (QUARTERLY, ("history_maximum",), 100000.5),
        (MONTHLY, ("percentile",), 50.25),
        (MONTHLY, ("percentile",), 100.1),
        # Wrong types and values.
        (MONTHLY, ("latest", "value"), "10.2"),
        (MONTHLY, ("monthly_change", "calculated"), 1),
        (MONTHLY, ("monthly_change", "flag"), "p"),
        (MONTHLY, ("monthly_change", "unit"), "points"),
        (MONTHLY, ("level_decimals",), 3),
        (MONTHLY, ("level_decimals",), True),
        (MONTHLY, ("id",), "unknown"),
        (MONTHLY, ("breakdown_of",), "gdp"),
        (MONTHLY, ("what_it_measures",), None),
        (MONTHLY, ("frequency",), "A"),
        (MONTHLY, ("comparison_basis",), "median"),
        (MONTHLY, ("comparison_basis",), None),
        (MONTHLY, ("source", "updated_on"), "2026-12-02T11:00:00+01:00"),
        (MONTHLY, ("source", "fetched_on"), None),
    ],
)
def test_wrong_value_is_rejected(name: str, path: FieldPath, value: object) -> None:
    document = load(name)
    parent: Any = document
    for step in path[:-1]:
        parent = parent[step]
    parent[path[-1]] = value

    with pytest.raises(ValidationError):
        validate(document)


def test_two_decimals_are_accepted_if_the_indicator_shows_them() -> None:
    document = load(MONTHLY)
    document["level_decimals"] = document["change_decimals"] = 2
    document["latest"]["value"] = 3.27
    document["yearly_change"]["value"] = -0.05

    validate(document)


def test_a_filter_may_leave_the_series_empty() -> None:
    document = load(QUARTERLY)
    document["series"] = []

    validate(document)


def test_a_change_without_data_is_not_a_change_that_does_not_exist() -> None:
    document = load(MONTHLY)
    document["monthly_change"] = None
    document["yearly_change"] |= {"value": None, "percentile": None}

    answer = validate(document)

    assert isinstance(answer, MonthlyIndicatorResponse)
    assert answer.monthly_change is None
    assert answer.yearly_change is not None
    assert answer.yearly_change.value is None


def test_openapi_tells_both_shapes_apart_by_frequency() -> None:
    schema = ADAPTER.json_schema(mode="serialization")

    assert schema["discriminator"]["propertyName"] == "frequency"
    assert set(schema["discriminator"]["mapping"]) == {"M", "Q"}


def test_only_adds_fields_to_the_answer_that_the_frontend_reads() -> None:
    current = load("unemployment-rate.fictitious.json")
    document = load(MONTHLY)

    # The frontend still reads the first contract, whose examples it keeps.
    for key in document.keys() - current.keys():
        del document[key]
    for change in ("monthly_change", "yearly_change"):
        del document[change]["flag"], document[change]["percentile"]
    assert document == current


def test_no_data_example_of_the_frontend_covers_every_empty_value() -> None:
    document = load("unemployment-rate-no-data.fictitious.json")

    assert document["latest"]["value"] is None
    assert document["monthly_change"]["value"] is None
    assert document["yearly_change"]["value"] is None
    assert document["percentile"] is None
    assert document["source"]["updated_on"] is None
    # A month in the middle is empty too, not only the last one.
    assert any(item["value"] is None for item in document["series"][:-1])


def test_error_body() -> None:
    assert ErrorResponse.model_validate_json('{"detail": "x"}').detail == "x"
    with pytest.raises(ValidationError):
        ErrorResponse.model_validate_json('{"detail": "x", "cause": "y"}')


# --- The figures of the examples ---


@pytest.mark.parametrize("name", INDICATORS)
def test_series_has_no_gaps(name: str) -> None:
    document = load(name)
    series = series_of(document)
    periods = [o.period for o in series.observations]
    step = series.frequency.months

    assert periods == [shift_months(periods[0], i * step) for i in range(len(periods))]
    start = document["late_start"]
    assert periods[0] == (date(2000, 1, 1) if start is None else period_date(start))
    assert document["latest"] == document["series"][-1]


@pytest.mark.parametrize("name", INDICATORS)
def test_example_figures_match_the_calculations(name: str) -> None:
    document = load(name)
    series = series_of(document)
    text = document["yearly_change"]["unit"]
    unit = ChangeUnit.PERCENT if text == "%" else ChangeUnit.POINTS
    is_monthly = series.frequency is Frequency.MONTHLY
    short = "monthly_change" if is_monthly else "quarterly_change"
    calculate_short = monthly_change if is_monthly else quarterly_change

    assert exact(document["percentile"]) == rounded(percentile(series))
    values = [o.value for o in series.observations if o.value is not None]
    assert exact(document["history_minimum"]) == min(values)
    assert exact(document["history_maximum"]) == max(values)
    for key, calculate in ((short, calculate_short), ("yearly_change", yearly_change)):
        change = document[key]
        if change is None:
            continue
        changes = calculate(series, unit)
        if not change["calculated"]:
            # A source publishes its changes already rounded to one decimal.
            changes = Series(
                changes.frequency,
                tuple(
                    Observation(o.period, rounded(o.value))
                    for o in changes.observations
                ),
            )
        assert exact(change["value"]) == rounded(changes.observations[-1].value)
        assert exact(change["percentile"]) == rounded(percentile(changes))
        assert change["unit"] == text


@pytest.mark.parametrize("name", INDICATORS)
def test_example_comparisons_match_the_calculations(name: str) -> None:
    document = load(name)
    series = series_of(document)
    text = document["yearly_change"]["unit"]
    unit = ChangeUnit.PERCENT if text == "%" else ChangeUnit.POINTS

    def shown(result: Comparison) -> dict[str, object]:
        return {
            "reference": rounded(result.reference, document["level_decimals"]),
            "current": rounded(result.current, document["level_decimals"]),
            "difference": rounded(result.difference, document["change_decimals"]),
            "unit": text,
        }

    def written(result: dict[str, Any]) -> dict[str, object]:
        return {k: v if k == "unit" else exact(v) for k, v in result.items()}

    assert [
        (
            c["label"],
            written(c["average"]),
            written(c["point"]),
            c["point_reference_period"],
        )
        for c in document["comparisons"]
    ] == [
        (
            episode.label,
            shown(compare_averages(series, episode, unit)),
            shown(compare_points(series, episode, unit)),
            period_text(
                episode.reference_periods(series.frequency)[-1], series.frequency
            ),
        )
        for episode in EPISODES
    ]


@pytest.mark.parametrize(("name", "indicator"), MOMENTS.items())
def test_moments_example_matches_the_calculations(name: str, indicator: str) -> None:
    document, source = load(name), load(indicator)
    series = series_of(source)
    level, change = document["level_decimals"], document["change_decimals"]
    unit = document["difference_unit"]
    found = compare_moments(
        series,
        ComparisonBasis(document["basis"]),
        ChangeUnit.PERCENT if unit == "%" else ChangeUnit.POINTS,
        level,
    )

    for key in ("id", "frequency", "unit", "level_decimals", "change_decimals"):
        assert document[key] == source[key]
    assert document["basis"] == source["comparison_basis"]
    assert unit == source["yearly_change"]["unit"]
    assert document["current"]["period"] == source["latest"]["period"]
    assert exact(document["current"]["value"]) == rounded(found.current.value, level)
    assert exact(document["minimum"]) == rounded(found.minimum, level)
    assert exact(document["maximum"]) == rounded(found.maximum, level)
    for key, record in (("highest", found.highest), ("lowest", found.lowest)):
        assert record is not None
        assert document[key] == {
            "period": period_text(record.period, series.frequency),
            "is_current": record.is_current,
        }
    assert [
        (m["period"], exact(m["value"]), exact(m["difference"]))
        for m in document["moments"]
    ] == [
        (
            period_text(m.period, series.frequency),
            rounded(m.value, level),
            rounded(m.difference, change),
        )
        for m in found.moments
    ]


@pytest.mark.parametrize("name", INDICATORS)
def test_example_episodes_match_the_specification(name: str) -> None:
    document = load(name)
    frequency = Frequency(document["frequency"])
    word = "month" if frequency is Frequency.MONTHLY else "quarter"
    expected = []
    for episode in EPISODES:
        periods = episode.recession_periods(frequency)
        expected.append(
            {
                "label": episode.label,
                f"first_{word}": period_text(periods[0], frequency),
                f"last_{word}": period_text(periods[-1], frequency),
            }
        )

    assert document["episodes"] == expected


# --- The tables of the contract ---


def test_list_example_matches_the_contract_and_the_ids() -> None:
    rows = [
        [i["id"], i["name"], i["block"], i["frequency"], i["breakdown_of"] or "null"]
        for i in load(LIST)["indicators"]
    ]

    assert rows == [row[1:] for row in contract_table("Orden")]
    assert [row[0] for row in rows] == list(get_args(IndicatorId))
    assert [row[0] for row in rows] == [row[0] for row in contract_table("`id`")]


def test_contract_uses_every_series_of_the_catalogue_once() -> None:
    codes = []
    for row in contract_table("`id`"):
        codes.append(row[1])
        published = (re.fullmatch(r"Publicada: `?([^`]+)", cell) for cell in row[4:6])
        codes += [match[1] for match in published if match]

    assert sorted(codes) == sorted(entry.source_code for entry in load_catalogue())


@pytest.mark.parametrize("name", INDICATORS)
def test_example_matches_its_row_of_the_contract(name: str) -> None:
    document = load(name)
    row = next(row for row in contract_table("`id`") if row[0] == document["id"])
    summary = next(i for i in load(LIST)["indicators"] if i["id"] == document["id"])
    short = "monthly_change" if document["frequency"] == "M" else "quarterly_change"

    assert {key: document[key] for key in summary} == summary
    texts = TEXTS[document["id"]]
    assert document["technical_name"] == texts.technical_name
    assert document["what_it_measures"] == texts.what_it_measures
    assert row[1:4] == [
        document["source"]["series_code"],
        document["unit"],
        document["adjustment"],
    ]
    for cell, key in ((row[4], short), (row[5], "yearly_change")):
        change = document[key]
        if change is None:
            assert cell.startswith("Null")
        else:
            assert cell.startswith("Calculada" if change["calculated"] else "Publicada")
            assert change["unit"] == row[6]
    assert row[7] == f"{document['level_decimals']} / {document['change_decimals']}"
    sources = [
        r for r in contract_table("Indicadores") if f"`{document['id']}`" in f"`{r[0]}`"
    ]
    assert [[r[1], r[2].strip("<>")] for r in sources] == [
        [document["source"]["name"], document["source"]["url"]]
    ]


# --- The definitions of the API ---


def test_only_home_sales_compares_averages() -> None:
    averages = [d.id for d in DEFINITIONS if d.comparison_basis == "average"]

    assert averages == ["home-sales"]


def test_definitions_match_the_first_table_of_the_contract() -> None:
    assert [
        [
            str(number),
            d.id,
            d.texts.name,
            d.block,
            d.frequency.value,
            d.breakdown_of or "null",
        ]
        for number, d in enumerate(DEFINITIONS, start=1)
    ] == contract_table("Orden")


def origin_matches(origin: ChangeOrigin, cell: str) -> bool:
    if origin is None:
        return cell.startswith("Null")
    if isinstance(origin, Published):
        return cell == f"Publicada: `{origin.series_code}"
    return cell == "Calculada"


@pytest.mark.parametrize("definition", DEFINITIONS, ids=lambda d: d.id)
def test_definition_matches_its_data_in_the_contract(definition: Definition) -> None:
    row = next(row for row in contract_table("`id`") if row[0] == definition.id)

    assert row[1:4] == [definition.series_code, definition.unit, definition.adjustment]
    assert origin_matches(definition.short_change, row[4]), row[4]
    assert origin_matches(definition.yearly_change, row[5]), row[5]
    assert row[6:] == [
        definition.change_unit,
        f"{definition.level_decimals} / {definition.change_decimals}",
    ]
    sources = [
        r for r in contract_table("Indicadores") if f"`{definition.id}`" in f"`{r[0]}`"
    ]
    assert [[r[1], r[2].strip("<>")] for r in sources] == [
        [definition.source.name, definition.url]
    ]


def test_definitions_match_the_catalogue() -> None:
    """Same source, code and frequency, and every series is used once."""
    used = [
        (d.source.code, code, d.frequency.value)
        for d in DEFINITIONS
        for code in d.series_codes
    ]

    assert sorted(used) == sorted(
        (entry.source, entry.source_code, entry.frequency) for entry in load_catalogue()
    )
