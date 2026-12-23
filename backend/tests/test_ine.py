"""INE reader: URLs, structural validation and the two requests (no network)."""

import io
import urllib.error
import urllib.request
from datetime import UTC, date, datetime, timedelta, timezone
from decimal import Decimal
from email.message import Message
from typing import Any, NoReturn
from urllib.parse import parse_qsl, urlsplit

import pytest
from ine_fixtures import (
    DATA,
    EMPTY,
    TABLES,
    dump,
    home_sales_entry,
    load_data,
    load_tables,
    read_fixture,
)

from observatorio.ingestion import ine, readers
from observatorio.ingestion.catalogue import IneEntry
from observatorio.ingestion.sources import (
    DownloadError,
    Fetch,
    ResponseValidationError,
    download,
)

ENTRY = home_sales_entry()
CET = timezone(timedelta(hours=1))
CEST = timezone(timedelta(hours=2))


def _data() -> dict[str, Any]:
    return load_data()


def _parse(document: dict[str, Any]) -> list[tuple[date, Decimal | None, str | None]]:
    return [(o.period, o.value, o.flag) for o in ine.parse_data(dump(document), ENTRY)]


def _fetch(data: bytes, tables: bytes) -> Fetch:
    def fetch(url: str) -> bytes:
        if url == ine.data_url(ENTRY):
            return data
        assert url == ine.tables_url(ENTRY)
        return tables

    return fetch


# --- URL (rule R9) ------------------------------------------------------------


def test_data_url_asks_for_the_whole_history() -> None:
    url = urlsplit(ine.data_url(ENTRY))
    assert url.geturl().startswith(
        "https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/ETDP1826?"
    )
    # date=19000101: starts before any INE data and has no end date; nult
    # (the last n periods) would cut the history.
    assert parse_qsl(url.query) == [("date", "19000101:"), ("det", "2")]


def test_tables_url_is_the_operation_list() -> None:
    assert ine.tables_url(ENTRY) == (
        "https://servicios.ine.es/wstempus/js/ES/TABLAS_OPERACION/ETDP"
    )


# --- Real responses ------------------------------------------------------------


def test_real_response_gives_the_whole_history() -> None:
    rows = _parse(_data())
    assert len(rows) == 238
    assert rows[0] == (date(2007, 1, 1), Decimal("83713"), None)
    assert rows[-3:] == [
        (date(2026, 8, 1), Decimal("49319"), "Provisional"),
        (date(2026, 9, 1), Decimal("54548"), "Provisional"),
        (date(2026, 10, 1), Decimal("52172"), "Provisional"),
    ]
    provisional = [period for period, _, flag in rows if flag == "Provisional"]
    assert (provisional[0], provisional[-1], len(provisional)) == (
        date(2026, 1, 1),
        date(2026, 10, 1),
        10,
    )


def test_period_comes_from_madrid_not_from_utc() -> None:
    # Fecha of 2007-01 is midnight in Madrid: in UTC it is still 2006-12-31.
    first = _data()["Data"][0]
    assert datetime.fromtimestamp(first["Fecha"] / 1000, UTC) == datetime(
        2006, 12, 31, 23, 0, tzinfo=UTC
    )
    assert _parse(_data())[0][0] == date(2007, 1, 1)


def test_fecha_is_not_used_for_the_period() -> None:
    document = _data()
    document["Data"][0]["Fecha"] = 0  # 1970-01-01: ignored
    assert _parse(document)[0][0] == date(2007, 1, 1)


def test_real_empty_response_is_rejected() -> None:
    with pytest.raises(ResponseValidationError, match="no observations"):
        ine.parse_data(read_fixture(EMPTY), ENTRY)


def test_real_table_list_gives_the_last_update() -> None:
    assert ine.parse_table_update(read_fixture(TABLES), ENTRY) == datetime(
        2026, 12, 16, 9, 0, tzinfo=CET
    )


def test_read_series_makes_both_requests() -> None:
    series = readers.read_series(
        ENTRY, _fetch(read_fixture(DATA), read_fixture(TABLES))
    )
    assert series.updated == datetime(2026, 12, 16, 9, 0, tzinfo=CET)
    assert len(series.observations) == 238


def test_failed_table_request_fails_the_series() -> None:
    def fetch(url: str) -> bytes:
        if url == ine.data_url(ENTRY):
            return read_fixture(DATA)
        raise DownloadError("HTTP 500")

    with pytest.raises(DownloadError):
        readers.read_series(ENTRY, fetch)


# --- Flags (rule R7) and missing values (rule R9) ------------------------------


def test_definitivo_has_no_flag_and_provisional_is_kept_as_text() -> None:
    flags = {flag for _, _, flag in _parse(_data())}
    assert flags == {None, "Provisional"}


def test_unknown_data_type_is_rejected() -> None:
    document = _data()
    document["Data"][5]["TipoDato"]["Nombre"] = "Avance"
    with pytest.raises(ResponseValidationError, match="unknown TipoDato 'Avance'"):
        _parse(document)


def test_null_value_is_kept_as_an_empty_row_with_its_flag() -> None:
    document = _data()
    document["Data"][-1]["Valor"] = None
    assert _parse(document)[-1] == (date(2026, 10, 1), None, "Provisional")


def test_row_without_valor_is_rejected() -> None:
    document = _data()
    del document["Data"][3]["Valor"]
    with pytest.raises(ResponseValidationError, match="has no Valor"):
        _parse(document)


def test_secret_value_rejects_the_series() -> None:
    document = _data()
    document["Data"][3]["Secreto"] = True
    with pytest.raises(ResponseValidationError, match="secret"):
        _parse(document)


@pytest.mark.parametrize("secret", [None, "false", 0])
def test_secreto_must_be_true_or_false(secret: object) -> None:
    document = _data()
    document["Data"][3]["Secreto"] = secret
    with pytest.raises(ResponseValidationError, match="Secreto"):
        _parse(document)


def test_text_value_is_rejected() -> None:
    document = _data()
    document["Data"][3]["Valor"] = "83713"
    with pytest.raises(ResponseValidationError, match="not a number"):
        _parse(document)


# --- Structure -------------------------------------------------------------------


def test_other_series_is_rejected() -> None:
    document = _data()
    document["COD"] = "ETDP1822"
    with pytest.raises(ResponseValidationError, match="not 'ETDP1826'"):
        _parse(document)


def test_repeated_period_is_rejected() -> None:
    document = _data()
    document["Data"].append(document["Data"][0])
    with pytest.raises(ResponseValidationError, match="repeats a period"):
        _parse(document)


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("NombrePeriodo", "2007M02"),
        ("NombrePeriodo", "2007T1"),
        ("Anyo", 2008),
        ("Anyo", "2007"),
    ],
)
def test_period_that_does_not_agree_is_rejected(field: str, value: object) -> None:
    document = _data()
    document["Data"][0][field] = value
    with pytest.raises(ResponseValidationError, match="period"):
        _parse(document)


def test_non_monthly_period_is_rejected() -> None:
    document = _data()
    document["Data"][0]["Periodo"]["FK_Periodicidad"] = 3
    with pytest.raises(ResponseValidationError, match="monthly period"):
        _parse(document)


@pytest.mark.parametrize(
    "payload",
    [
        # Real body of the INE for an unknown function (HTTP 200, plain text).
        "La operación indicada no existe (TABLAS_SERIE)".encode(),
        b"[]",
        b"<!DOCTYPE html><title>500</title>",
    ],
)
def test_body_that_is_not_a_series_is_rejected(payload: bytes) -> None:
    with pytest.raises(ResponseValidationError):
        ine.parse_data(payload, ENTRY)


def test_unknown_series_code_fails_the_download(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Real behaviour on 2026-12-23: DATOS_SERIE/ETDP99999 answers HTTP 500
    # with an HTML page.
    def urlopen(request: urllib.request.Request, timeout: float) -> NoReturn:
        raise urllib.error.HTTPError(
            request.full_url,
            500,
            "Internal Server Error",
            Message(),
            io.BytesIO(b"<html>"),
        )

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    with pytest.raises(DownloadError, match="HTTP 500 from servicios.ine.es"):
        download(ine.data_url(IneEntry("ETDP99999", "ETDP", 6150, "M")))


# --- Last update (Ultima_Modificacion) --------------------------------------------


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("Wed Dec 16 09:00:00 CET 2026", datetime(2026, 12, 16, 9, 0, tzinfo=CET)),
        ("Fri Jul 17 09:00:00 CEST 2026", datetime(2026, 7, 17, 9, 0, tzinfo=CEST)),
    ],
)
def test_last_update_in_winter_and_summer(raw: str, expected: datetime) -> None:
    updated = ine.parse_last_update(raw)
    assert updated == expected
    assert updated.utcoffset() == expected.utcoffset()


@pytest.mark.parametrize(
    "raw",
    [
        "Wed Dec 16 09:00:00 UTC 2026",
        "Wed Dec 16 09:00:00 GMT 2026",
        "Wed Dec 16 09:00:00 2026",
        "Mié Dic 16 09:00:00 CET 2026",
        "Wed Dez 16 09:00:00 CET 2026",
        "Thu Dec 16 09:00:00 CET 2026",
        "Wed Feb 30 09:00:00 CET 2026",
        "16-12-2026, 09:00",
        None,
    ],
)
def test_invalid_last_update_is_rejected(raw: object) -> None:
    with pytest.raises(ResponseValidationError, match="Ultima_Modificacion"):
        ine.parse_last_update(raw)


def test_table_missing_from_the_list_is_rejected() -> None:
    other = IneEntry("ETDP1826", "ETDP", 999999, "M")
    with pytest.raises(ResponseValidationError, match="table 999999"):
        ine.parse_table_update(read_fixture(TABLES), other)


def test_table_listed_twice_is_rejected() -> None:
    tables = load_tables()
    tables.extend(t for t in list(tables) if t["Id"] == 6150)
    with pytest.raises(ResponseValidationError, match="found it 2 times"):
        ine.parse_table_update(dump(tables), ENTRY)
