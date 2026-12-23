"""Eurostat URL and structural validation of JSON-stat responses (no network)."""

from datetime import UTC, date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any
from urllib.parse import parse_qsl, urlsplit

import pytest
from eurostat_fixtures import (
    catalogue_entry,
    catalogue_entry_by_code,
    dump,
    eurostat_catalogue,
    load_fixture,
    read_fixture,
)

from observatorio.ingestion.catalogue import EurostatEntry
from observatorio.ingestion.eurostat import build_url, parse_response
from observatorio.ingestion.sources import ResponseValidationError

HEADLINE = catalogue_entry("TOTAL", "T")
RECENT = "une_rt_m_TOTAL_T_since_2025-01.json"
GDP = catalogue_entry_by_code("namq_10_gdp.Q.CLV20_MEUR.SCA.B1GQ.ES")
GDP_FULL = "namq_10_gdp_CLV20_MEUR_full.json"
# Index of 2025-01 in the cut fixture (time is its only dimension of size > 1).
FIRST = "0"


def _recent() -> dict[str, Any]:
    return load_fixture(RECENT)


def _parse(document: dict[str, Any]) -> list[tuple[date, Decimal | None, str | None]]:
    series = parse_response(dump(document), HEADLINE)
    return [(o.period, o.value, o.flag) for o in series.observations]


# --- URL ---------------------------------------------------------------------


@pytest.mark.parametrize("entry", eurostat_catalogue(), ids=lambda e: e.source_code)
def test_url_never_has_a_time_filter(entry: EurostatEntry) -> None:
    # Rule R9 deletes stored periods missing from the response: a response cut
    # by time would delete the rest of the history.
    parameters = [
        name.lower() for name, _ in parse_qsl(urlsplit(build_url(entry)).query)
    ]
    assert not [name for name in parameters if "time" in name]


def test_url_filters_every_catalogue_dimension() -> None:
    url = urlsplit(build_url(HEADLINE))
    assert url.geturl().startswith(
        "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m?"
    )
    assert parse_qsl(url.query) == [
        ("format", "JSON"),
        ("lang", "EN"),
        ("freq", "M"),
        ("s_adj", "SA"),
        ("age", "TOTAL"),
        ("unit", "PC_ACT"),
        ("sex", "T"),
        ("geo", "ES"),
    ]


# --- Real responses ----------------------------------------------------------


def test_full_real_response_keeps_all_history() -> None:
    series = parse_response(read_fixture("une_rt_m_TOTAL_T_full.json"), HEADLINE)
    observations = series.observations
    assert series.updated == datetime(2026, 12, 2, 10, 0, tzinfo=UTC)
    assert len(observations) == 487
    # 1983-01 to 1986-03 come in the time dimension without value or flag: no row.
    assert observations[0].period == date(1986, 4, 1)
    assert observations[-1].period == date(2026, 10, 1)
    flagged = [(o.period, o.flag) for o in observations if o.flag is not None]
    assert flagged == [(date(1995, 12, 1), "d")]
    assert all(isinstance(o.value, Decimal) for o in observations)


def test_full_real_quarterly_response_keeps_all_history() -> None:
    series = parse_response(read_fixture(GDP_FULL), GDP)
    observations = series.observations
    assert series.updated == datetime(2026, 12, 23, 10, 0, tzinfo=UTC)
    # 1978-Q1 to 1994-Q4 come in the time dimension without value or flag.
    assert len(observations) == 127
    assert (observations[0].period, observations[0].value) == (
        date(1995, 1, 1),
        Decimal("189189.0"),
    )
    assert (observations[-1].period, observations[-1].value) == (
        date(2026, 7, 1),
        Decimal("359294.0"),
    )
    flagged = [o.period for o in observations if o.flag == "p"]
    assert flagged == [
        date(year, month, 1)
        for year in (2024, 2025, 2026)
        for month in (1, 4, 7, 10)
        if date(year, month, 1) <= date(2026, 7, 1)
    ]


def test_quarters_are_stored_on_their_first_day() -> None:
    periods = {
        o.period for o in parse_response(read_fixture(GDP_FULL), GDP).observations
    }
    # 2025-Q1, Q2, Q3 and Q4.
    assert {date(2025, month, 1) for month in (1, 4, 7, 10)} <= periods
    assert {period.month for period in periods} == {1, 4, 7, 10}


def test_updated_keeps_its_time_zone() -> None:
    series = parse_response(read_fixture(RECENT), HEADLINE)
    assert series.updated is not None
    assert series.updated.utcoffset() == timedelta(hours=1)
    assert series.updated.tzinfo == timezone(timedelta(hours=1))


def test_values_are_exact_decimals() -> None:
    document = _recent()
    document["value"][FIRST] = 10.1
    assert _parse(document)[0][1] == Decimal("10.1")


# --- Missing values (rule R9) -------------------------------------------------


def test_null_value_with_flag_gives_an_empty_row() -> None:
    document = _recent()
    document["value"][FIRST] = None
    document["status"] = {FIRST: "c"}
    assert _parse(document)[0] == (date(2025, 1, 1), None, "c")


def test_null_value_without_flag_gives_an_empty_row() -> None:
    document = _recent()
    document["value"][FIRST] = None
    assert _parse(document)[0] == (date(2025, 1, 1), None, None)


def test_flag_without_value_gives_an_empty_row() -> None:
    document = _recent()
    del document["value"][FIRST]
    document["status"] = {FIRST: "c"}
    assert _parse(document)[0] == (date(2025, 1, 1), None, "c")


def test_no_value_and_no_flag_gives_no_row() -> None:
    document = _recent()
    del document["value"][FIRST]
    assert _parse(document)[0][0] == date(2025, 2, 1)


def test_flag_is_kept_with_its_value() -> None:
    document = _recent()
    document["status"] = {FIRST: "p"}
    period, value, flag = _parse(document)[0]
    assert (period, flag) == (date(2025, 1, 1), "p")
    assert value is not None


# --- Rejected responses -------------------------------------------------------


def test_missing_series_is_rejected() -> None:
    # Real answer of Eurostat to unit=XXX: HTTP 200, unit of size 0, no values.
    with pytest.raises(ResponseValidationError, match="Dimension unit"):
        parse_response(read_fixture("une_rt_m_unknown_unit.json"), HEADLINE)


def test_response_without_observations_is_rejected() -> None:
    document = _recent()
    document["value"] = {}
    with pytest.raises(ResponseValidationError, match="no observations"):
        _parse(document)


def test_other_series_is_rejected() -> None:
    # A real response for women given to the headline series.
    payload = read_fixture("une_rt_m_TOTAL_F_since_2025-01.json")
    with pytest.raises(ResponseValidationError, match="Dimension sex"):
        parse_response(payload, HEADLINE)


def test_different_dimension_value_is_rejected() -> None:
    document = _recent()
    document["dimension"]["s_adj"]["category"]["index"] = {"NSA": 0}
    with pytest.raises(ResponseValidationError, match="Dimension s_adj"):
        _parse(document)


def test_extra_dimension_is_rejected() -> None:
    document = _recent()
    document["id"].insert(0, "extra")
    document["size"].insert(0, 1)
    document["dimension"]["extra"] = {"category": {"index": {"X": 0}}}
    with pytest.raises(ResponseValidationError, match="do not match the catalogue"):
        _parse(document)


def test_missing_dimension_is_rejected() -> None:
    document = _recent()
    position = document["id"].index("geo")
    del document["id"][position]
    del document["size"][position]
    with pytest.raises(ResponseValidationError, match="do not match the catalogue"):
        _parse(document)


@pytest.mark.parametrize(
    "period", ["2025M01", "2025-13", "2025-1", "2025-01-01", "2025Q1"]
)
def test_malformed_period_is_rejected(period: str) -> None:
    document = _recent()
    index = document["dimension"]["time"]["category"]["index"]
    index[period] = index.pop("2025-01")
    with pytest.raises(ResponseValidationError, match="is not a month"):
        _parse(document)


def _gdp_with_period(code: str) -> bytes:
    """The real GDP response with its last quarter (2026-Q3) renamed."""
    document = load_fixture(GDP_FULL)
    index = document["dimension"]["time"]["category"]["index"]
    index[code] = index.pop("2026-Q3")
    return dump(document)


@pytest.mark.parametrize(
    "period", ["2026-Q0", "2026-Q5", "2026Q3", "2026-q3", "2026-T3", "2026-Q03"]
)
def test_malformed_quarter_is_rejected(period: str) -> None:
    with pytest.raises(ResponseValidationError, match="is not a quarter"):
        parse_response(_gdp_with_period(period), GDP)


def test_month_in_a_quarterly_series_is_rejected() -> None:
    with pytest.raises(ResponseValidationError, match="is not a quarter"):
        parse_response(_gdp_with_period("2026-07"), GDP)


def test_quarter_in_a_monthly_series_is_rejected() -> None:
    document = _recent()
    index = document["dimension"]["time"]["category"]["index"]
    index["2025-Q1"] = index.pop("2025-01")
    with pytest.raises(ResponseValidationError, match="is not a month"):
        _parse(document)


def test_repeated_period_is_rejected() -> None:
    text = dump(_recent()).replace(b'{"2025-01": 0', b'{"2025-01": 0, "2025-01": 0', 1)
    with pytest.raises(ResponseValidationError, match="repeats the keys"):
        parse_response(text, HEADLINE)


def test_two_periods_in_one_position_are_rejected() -> None:
    document = _recent()
    document["dimension"]["time"]["category"]["index"]["2025-02"] = 0
    with pytest.raises(ResponseValidationError, match="positions do not match"):
        _parse(document)


@pytest.mark.parametrize("value", ["12.3", ":", True, [1]])
def test_value_that_is_not_a_number_is_rejected(value: object) -> None:
    document = _recent()
    document["value"][FIRST] = value
    with pytest.raises(ResponseValidationError, match="not a number"):
        _parse(document)


def test_index_outside_the_cube_is_rejected() -> None:
    document = _recent()
    document["value"]["9999"] = 1.0
    with pytest.raises(ResponseValidationError, match="invalid index"):
        _parse(document)


@pytest.mark.parametrize(
    "body",
    [
        {"error": {"status": "400", "label": "Bad request"}},
        {
            "warning": {
                "status": 413,
                "label": "ASYNCHRONOUS_RESPONSE. Your request will be treated "
                "asynchronously. Please try again later.",
            }
        },
    ],
)
def test_error_and_asynchronous_bodies_are_rejected(body: dict[str, Any]) -> None:
    with pytest.raises(ResponseValidationError, match="Eurostat returned"):
        _parse(body)


@pytest.mark.parametrize("updated", [None, "yesterday", "2026-12-02T11:00:00"])
def test_invalid_updated_date_is_rejected(updated: str | None) -> None:
    document = _recent()
    document["updated"] = updated
    with pytest.raises(ResponseValidationError, match="updated"):
        _parse(document)


def test_payload_that_is_not_json_is_rejected() -> None:
    with pytest.raises(ResponseValidationError, match="not valid JSON"):
        parse_response(b"<html>Service unavailable</html>", HEADLINE)
