"""Download and validate one series from the INE API (Tempus3, JSON).

API reference: https://www.ine.es/dyngs/DAB/index.htm?cid=1100
Specification: docs/datos/especificacion-cuadro.md, §3 #29 and §8.

One series needs two requests, and only this module knows it:
1. DATOS_SERIE/{code}: the observations;
2. TABLAS_OPERACION/{operation}: the last update date of the table that
   publishes the series (field Ultima_Modificacion), required by the INE
   licence (spec §8). If it fails, the whole series fails (decided by Pablo).

Most of what is validated here is NOT documented by the INE: the field names
of det=2, the time zone of Fecha, the TipoDato values, Secreto and the format
of Ultima_Modificacion. It was checked in real responses on 2026-12-23
(tests/ine_fixtures.py). Anything different is rejected rather than guessed.
"""

import re
from datetime import date, datetime, timedelta, timezone
from typing import Final

from observatorio.ingestion.catalogue import IneEntry
from observatorio.ingestion.sources import (
    Fetch,
    ResponseValidationError,
    SourceObservation,
    SourceSeries,
    load_json,
    number,
)

BASE_URL = "https://servicios.ine.es/wstempus/js/ES/"

# Whole history, fixed here and never taken from the catalogue (rule R9).
# The API answers 404 to DATOS_SERIE with no parameter, so one is needed:
# - date=19000101: is "from 1900-01-01 on", with no end date. The open form
#   "date=aaaammdd:" is documented by example (cid=1100: date=20240101:). It
#   cannot cut anything: it starts before any INE data and has no end.
# - nult (the last n periods) is never used: any n would cut a long enough
#   series, and R9 would then delete the rest of its history.
# - det=2 gives the period, the data type and Secreto of each row.
HISTORY_QUERY: Final = "date=19000101:&det=2"

# Periodicity id of a monthly period in Tempus3: TABLAS_OPERACION gives
# FK_Periodicidad 1 with tip=A as T3_Periodicidad "Mensual" (checked 2026-12-23).
MONTHLY_PERIODICITY = 1
MONTHLY_NAME = re.compile(r"^(\d{4})M(0[1-9]|1[0-2])$")

# TipoDato.Nombre as the INE publishes it -> flag stored (rule R7). The INE
# publishes no list of data types; these are the two seen in ETDP1826. Any
# other value rejects the series.
FLAGS: Final[dict[str, str | None]] = {"Definitivo": None, "Provisional": "Provisional"}

# Ultima_Modificacion, e.g. "Wed Dec 16 09:00:00 CET 2026" (a Java date). The
# months and zones are translated here, never by the system locale or by how
# Python reads "CET": only Madrid's two zones are accepted.
LAST_UPDATE = re.compile(
    r"^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([A-Z][a-z]{2}) (\d{2}) "
    r"(\d{2}):(\d{2}):(\d{2}) ([A-Z]+) (\d{4})$"
)
MONTHS: Final = {
    name: month
    for month, name in enumerate(
        [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov",
            "Dec",
        ],  # fmt: skip
        start=1,
    )
}
WEEKDAYS: Final = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
ZONES: Final = {
    "CET": timezone(timedelta(hours=1)),
    "CEST": timezone(timedelta(hours=2)),
}


def data_url(entry: IneEntry) -> str:
    """URL of the whole history of one series (see HISTORY_QUERY)."""
    return f"{BASE_URL}DATOS_SERIE/{entry.code}?{HISTORY_QUERY}"


def tables_url(entry: IneEntry) -> str:
    """URL of the list of tables of the operation, with their last update."""
    return f"{BASE_URL}TABLAS_OPERACION/{entry.operation}"


def read_series(entry: IneEntry, fetch: Fetch) -> SourceSeries:
    """Download and validate one INE series: data first, then its table date."""
    observations = parse_data(fetch(data_url(entry)), entry)
    updated = parse_table_update(fetch(tables_url(entry)), entry)
    return SourceSeries(updated=updated, observations=observations)


def parse_data(payload: bytes, entry: IneEntry) -> tuple[SourceObservation, ...]:
    """Validate a DATOS_SERIE response (det=2) and extract its observations.

    - COD must be the requested code and Data a non-empty list.
    - The period comes from Anyo and Periodo, never from Fecha: Fecha is
      midnight in Madrid, so read in UTC it falls in the previous month.
    - Valor null gives a row with an empty value and its flag (rule R9); a
      row without the key Valor is rejected.
    - Secreto true rejects the series (decided by Pablo: undocumented, and
      never seen in this series).
    """
    document = load_json(payload)
    if not isinstance(document, dict):
        raise ResponseValidationError("Response is not a JSON object.")
    if document.get("COD") != entry.code:
        raise ResponseValidationError(
            f"Response is for series {document.get('COD')!r}, not {entry.code!r}."
        )
    rows = document.get("Data")
    if not isinstance(rows, list) or not rows:
        raise ResponseValidationError(f"Response has no observations for {entry.code}.")

    observations = [_observation(position, row) for position, row in enumerate(rows)]
    periods = [observation.period for observation in observations]
    if len(set(periods)) != len(periods):
        raise ResponseValidationError("Response repeats a period.")
    return tuple(sorted(observations, key=lambda observation: observation.period))


def _observation(position: int, row: object) -> SourceObservation:
    where = f"Row {position}"
    if not isinstance(row, dict):
        raise ResponseValidationError(f"{where} is not an object.")
    for key in ("Anyo", "Periodo", "NombrePeriodo", "TipoDato", "Valor", "Secreto"):
        if key not in row:
            raise ResponseValidationError(f"{where} has no {key}.")

    secret = row["Secreto"]
    if not isinstance(secret, bool):
        raise ResponseValidationError(f"{where}: Secreto is not true or false.")
    if secret:
        raise ResponseValidationError(f"{where} is secret (Secreto = true).")

    data_type = row["TipoDato"]
    name = data_type.get("Nombre") if isinstance(data_type, dict) else None
    if not isinstance(name, str) or name not in FLAGS:
        raise ResponseValidationError(
            f"{where}: unknown TipoDato {name!r}; expected one of {sorted(FLAGS)}."
        )

    return SourceObservation(
        period=_period(where, row),
        value=number(row["Valor"], f"{where}: Valor"),
        flag=FLAGS[name],
    )


def _period(where: str, row: dict[str, object]) -> date:
    """First day of the month, from Anyo and Periodo.Codigo.

    Both must agree with NombrePeriodo (e.g. 2026M10) and the period must be
    monthly; otherwise the period is ambiguous and the response is rejected.
    """
    year = row["Anyo"]
    period = row["Periodo"]
    code = period.get("Codigo") if isinstance(period, dict) else None
    periodicity = period.get("FK_Periodicidad") if isinstance(period, dict) else None
    if (
        not isinstance(year, int)
        or isinstance(year, bool)
        or periodicity != MONTHLY_PERIODICITY
        or not isinstance(code, str)
        or not code.isdecimal()
    ):
        raise ResponseValidationError(f"{where} has no valid monthly period.")
    name = MONTHLY_NAME.match(str(row["NombrePeriodo"]))
    if name is None or (int(name[1]), int(name[2])) != (year, int(code)):
        raise ResponseValidationError(
            f"{where}: period {row['NombrePeriodo']!r} does not match "
            f"Anyo {year} and Periodo {code!r}."
        )
    return date(year, int(code), 1)


def parse_table_update(payload: bytes, entry: IneEntry) -> datetime:
    """Ultima_Modificacion of the catalogue's table in TABLAS_OPERACION."""
    document = load_json(payload)
    if not isinstance(document, list):
        raise ResponseValidationError("Table list is not a JSON array.")
    matches = [
        table
        for table in document
        if isinstance(table, dict) and table.get("Id") == entry.table
    ]
    if len(matches) != 1:
        raise ResponseValidationError(
            f"Operation {entry.operation}: expected table {entry.table} once, "
            f"found it {len(matches)} times."
        )
    return parse_last_update(matches[0].get("Ultima_Modificacion"))


def parse_last_update(raw: object) -> datetime:
    """'Wed Dec 16 09:00:00 CET 2026' -> 2026-12-16 09:00 +01:00.

    Months, weekdays and zones are translated explicitly; CET is +01:00 and
    CEST is +02:00, and any other zone is rejected. The weekday must match
    the date.
    """
    match = LAST_UPDATE.match(raw) if isinstance(raw, str) else None
    if match is None:
        raise ResponseValidationError(f"Invalid Ultima_Modificacion: {raw!r}.")
    weekday, month, day, hour, minute, second, zone, year = match.groups()
    if month not in MONTHS:
        raise ResponseValidationError(f"Ultima_Modificacion: unknown month {month!r}.")
    if zone not in ZONES:
        raise ResponseValidationError(
            f"Ultima_Modificacion: zone {zone!r} is not CET or CEST."
        )
    try:
        updated = datetime(
            int(year), MONTHS[month], int(day),
            int(hour), int(minute), int(second),
            tzinfo=ZONES[zone],
        )  # fmt: skip
    except ValueError as error:
        raise ResponseValidationError(
            f"Invalid Ultima_Modificacion: {raw!r}."
        ) from error
    if WEEKDAYS[updated.weekday()] != weekday:
        raise ResponseValidationError(
            f"Ultima_Modificacion: {raw!r} is not a {weekday}."
        )
    return updated
