"""Banco de España reader: URL and structural validation (no network)."""

from datetime import date
from decimal import Decimal
from urllib.parse import parse_qs, urlsplit

import pytest
from bde_fixtures import (
    BOND_CODE,
    CUT,
    DOUBTFUL_CODE,
    FINANCING_CODE,
    FULL,
    TWO_SERIES,
    UNKNOWN,
    WITH_NULL,
    bde_entry,
    dump,
    load_bond,
    read_fixture,
)

from observatorio.ingestion import bde, readers
from observatorio.ingestion.catalogue import BdeEntry
from observatorio.ingestion.sources import ResponseValidationError

BOND = bde_entry(BOND_CODE)


def _rejects(document: object, message: str) -> None:
    with pytest.raises(ResponseValidationError, match=message):
        bde.parse_series(dump(document), BOND)


# --- URL (rule R9) ------------------------------------------------------------


@pytest.mark.parametrize("code", [BOND_CODE, FINANCING_CODE, DOUBTFUL_CODE])
def test_url_always_asks_for_the_whole_history(code: str) -> None:
    url = urlsplit(bde.build_url(bde_entry(code)))
    assert url.geturl().startswith(
        "https://app.bde.es/bierest/resources/srdatosapp/listaSeries?"
    )
    # Without rango the API returns only the last 30 months.
    assert parse_qs(url.query) == {
        "idioma": ["es"],
        "series": [code],
        "rango": ["MAX"],
    }


# --- Real responses ------------------------------------------------------------


@pytest.mark.parametrize(
    ("code", "count", "first", "last"),
    [
        (
            BOND_CODE,
            421,
            (date(1991, 11, 1), "11.457"),
            [
                (date(2026, 9, 1), "3.935"),
                (date(2026, 10, 1), "4.066"),
                (date(2026, 11, 1), "3.888"),
            ],
        ),
        (
            FINANCING_CODE,
            371,
            (date(1995, 12, 1), "9.24"),
            [
                (date(2026, 8, 1), "5.2"),
                (date(2026, 9, 1), "5.21"),
                (date(2026, 10, 1), "5.18"),
            ],
        ),
        (
            DOUBTFUL_CODE,
            550,
            (date(1980, 12, 1), "3.16"),
            [
                (date(2026, 7, 1), "2.51"),
                (date(2026, 8, 1), "2.53"),
                (date(2026, 9, 1), "2.5"),
            ],
        ),
    ],
)
def test_real_response_gives_the_whole_history(
    code: str,
    count: int,
    first: tuple[date, str],
    last: list[tuple[date, str]],
) -> None:
    requested: list[str] = []

    def fetch(url: str) -> bytes:
        requested.append(url)
        return read_fixture(FULL[code])

    entry = bde_entry(code)
    series = readers.read_series(entry, fetch)

    assert requested == [bde.build_url(entry)]  # one request per series
    rows = [(o.period, o.value) for o in series.observations]
    assert len(rows) == count
    assert rows[0] == (first[0], Decimal(first[1]))
    assert rows[-3:] == [(period, Decimal(value)) for period, value in last]
    # The source gives neither a last update date (V4) nor flags.
    assert series.updated is None
    assert {o.flag for o in series.observations} == {None}


def test_real_null_is_kept_as_an_empty_row() -> None:
    entry = BdeEntry("D_G2B1F0ZN", "M")
    rows = {
        o.period: o.value
        for o in bde.parse_series(read_fixture(WITH_NULL), entry).observations
    }
    assert len(rows) == 472
    assert [period for period, value in rows.items() if value is None] == [
        date(1987, 10, 1)
    ]


def test_real_cut_response_is_rejected() -> None:
    # rango=30M: fechaInicio still says 1991-11, the first date is 2024-05.
    with pytest.raises(ResponseValidationError, match="fechaInicio"):
        bde.parse_series(read_fixture(CUT), BOND)


def test_real_response_with_two_series_is_rejected() -> None:
    with pytest.raises(ResponseValidationError, match="found 2"):
        bde.parse_series(read_fixture(TWO_SERIES), BOND)


def test_real_error_body_is_rejected() -> None:
    # It comes with HTTP 412, which download() already rejects; with HTTP 200
    # the structure would reject it too.
    with pytest.raises(ResponseValidationError, match="not a JSON array"):
        bde.parse_series(read_fixture(UNKNOWN), BOND)


# --- Periods -------------------------------------------------------------------


def test_order_of_the_response_does_not_matter() -> None:
    document = load_bond()
    expected = bde.parse_series(dump(document), BOND)
    document[0]["fechas"].reverse()
    document[0]["valores"].reverse()
    assert bde.parse_series(dump(document), BOND) == expected


@pytest.mark.parametrize(
    "raw",
    [
        "2026-10-31T23:00:00Z",  # midnight in Madrid read in UTC: other month
        "2026-11-30T09:15:00Z",
        "2026-13-01T09:15:00Z",
        "0000-11-01T09:15:00Z",
        "2026-11-01T09:15:00+01:00",
        "2026-11-01T09:15:00Z\n",
        "2026-11-01",
        "2026-11",
        20261101,
        None,
    ],
)
def test_date_in_another_format_is_rejected(raw: object) -> None:
    document = load_bond()
    document[0]["fechas"][0] = raw
    _rejects(document, "fechas")


def test_repeated_period_is_rejected() -> None:
    document = load_bond()
    document[0]["fechas"][1] = document[0]["fechas"][0]
    _rejects(document, "repeats a period")


@pytest.mark.parametrize(("field", "position"), [("fechaInicio", -1), ("fechaFin", 0)])
def test_history_cut_at_either_end_is_rejected(field: str, position: int) -> None:
    document = load_bond()
    del document[0]["fechas"][position]
    del document[0]["valores"][position]
    _rejects(document, field)


@pytest.mark.parametrize("field", ["fechaInicio", "fechaFin"])
def test_missing_limit_is_rejected(field: str) -> None:
    document = load_bond()
    del document[0][field]
    _rejects(document, field)


def test_month_missing_in_the_middle_is_not_detected() -> None:
    # Known limit, written down in ADR-014: only the two ends are checked.
    document = load_bond()
    del document[0]["fechas"][100]
    del document[0]["valores"][100]
    assert len(bde.parse_series(dump(document), BOND).observations) == 420


# --- Structure -------------------------------------------------------------------


@pytest.mark.parametrize("field", ["fechas", "valores"])
def test_lists_of_different_length_are_rejected(field: str) -> None:
    document = load_bond()
    del document[0][field][5]
    _rejects(document, "same length")


def test_response_without_observations_is_rejected() -> None:
    document = load_bond()
    document[0]["fechas"] = []
    document[0]["valores"] = []
    _rejects(document, "no observations")


@pytest.mark.parametrize("field", ["fechas", "valores"])
def test_missing_list_is_rejected(field: str) -> None:
    document = load_bond()
    del document[0][field]
    _rejects(document, "no observations")


def test_empty_array_is_rejected() -> None:
    _rejects([], "found 0")


def test_other_series_is_rejected() -> None:
    document = load_bond()
    document[0]["serie"] = DOUBTFUL_CODE
    _rejects(document, f"not '{BOND_CODE}'")


@pytest.mark.parametrize("frequency", ["Q", "D", "A", None])
def test_other_frequency_is_rejected(frequency: object) -> None:
    document = load_bond()
    document[0]["codFrecuencia"] = frequency
    _rejects(document, "codFrecuencia")


@pytest.mark.parametrize("value", ["3.888", "_", True, [3.888]])
def test_value_that_is_not_a_number_is_rejected(value: object) -> None:
    document = load_bond()
    document[0]["valores"][0] = value
    _rejects(document, "not a number")


@pytest.mark.parametrize("payload", [b"", b"<html></html>", b'["D_G2B1I0ZP"]'])
def test_body_that_is_not_a_series_is_rejected(payload: bytes) -> None:
    with pytest.raises(ResponseValidationError):
        bde.parse_series(payload, BOND)
