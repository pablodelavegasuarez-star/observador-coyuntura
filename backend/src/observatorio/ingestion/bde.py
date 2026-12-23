"""Download and validate one series from the Banco de España API (JSON).

API reference:
https://www.bde.es/webbe/es/estadisticas/recursos/api-estadisticas-bde.html
Specification: docs/datos/especificacion-cuadro.md, §3 #19, #20 and #22, and §8.

One request per series (listaSeries), although the API accepts several codes:
this way the failure of one series does not affect the others (ADR-014).

The API gives neither a last update date nor flags for provisional values, so
SourceSeries.updated is None (decided by Pablo, 2026-12-23: it is never
replaced by another date) and no observation has a flag (rule R7).
"""

import re
from datetime import date
from typing import Final
from urllib.parse import urlencode

from observatorio.ingestion.catalogue import BdeEntry
from observatorio.ingestion.sources import (
    Fetch,
    ResponseValidationError,
    SourceObservation,
    SourceSeries,
    load_json,
    number,
)

BASE_URL = "https://app.bde.es/bierest/resources/srdatosapp/listaSeries"

# Whole history, fixed here and never taken from the catalogue (rule R9).
# "MAX (toda la serie)" in the API reference. Without rango the API returns
# only the last 30 months, and R9 would then delete the rest of the history.
HISTORY_RANGE: Final = "MAX"

# A monthly period is dated the 1st of its month (documented). The time is
# 09:15Z in winter and 08:15Z in summer (observed, not documented). Year and
# month are read from the text, with no time zone conversion, so the period
# cannot move to another month; any day other than the 1st is rejected.
MONTHLY_DATE = re.compile(r"(\d{4})-(\d{2})-01T\d{2}:\d{2}:\d{2}Z", re.ASCII)


def build_url(entry: BdeEntry) -> str:
    """URL of the whole history of one series (see HISTORY_RANGE)."""
    query = urlencode({"idioma": "es", "series": entry.code, "rango": HISTORY_RANGE})
    return f"{BASE_URL}?{query}"


def read_series(entry: BdeEntry, fetch: Fetch) -> SourceSeries:
    """Download and validate one Banco de España series."""
    return parse_series(fetch(build_url(entry)), entry)


def parse_series(payload: bytes, entry: BdeEntry) -> SourceSeries:
    """Validate a listaSeries response and extract its observations.

    - Exactly one series, with the requested code and frequency.
    - fechas and valores are paired by position ("en el mismo orden",
      documented) and must have the same length. They come newest first, but
      that is not documented, so the order is not relied on.
    - A null value gives a row with an empty value (rule R9).
    - The history must not be cut at either end (see _check_limits).
    """
    document = load_json(payload)
    if not isinstance(document, list):
        raise ResponseValidationError("Response is not a JSON array.")
    if len(document) != 1:
        raise ResponseValidationError(
            f"Expected one series in the response, found {len(document)}."
        )
    series = document[0]
    if not isinstance(series, dict):
        raise ResponseValidationError("The series is not a JSON object.")
    if series.get("serie") != entry.code:
        raise ResponseValidationError(
            f"Response is for series {series.get('serie')!r}, not {entry.code!r}."
        )
    if series.get("codFrecuencia") != entry.frequency:
        raise ResponseValidationError(
            f"codFrecuencia is {series.get('codFrecuencia')!r}, "
            f"not {entry.frequency!r}."
        )

    dates = series.get("fechas")
    values = series.get("valores")
    if not isinstance(dates, list) or not isinstance(values, list) or not dates:
        raise ResponseValidationError(f"Response has no observations for {entry.code}.")
    if len(dates) != len(values):
        raise ResponseValidationError(
            f"fechas ({len(dates)}) and valores ({len(values)}) do not have "
            "the same length."
        )

    observations = [
        SourceObservation(
            period=_period(raw, f"fechas[{position}]"),
            value=number(value, f"valores[{position}]"),
            flag=None,
        )
        for position, (raw, value) in enumerate(zip(dates, values, strict=True))
    ]
    observations.sort(key=lambda observation: observation.period)
    periods = [observation.period for observation in observations]
    if len(set(periods)) != len(periods):
        raise ResponseValidationError("Response repeats a period.")
    _check_limits(series, first=periods[0], last=periods[-1])
    return SourceSeries(updated=None, observations=tuple(observations))


def _period(raw: object, where: str) -> date:
    """'2026-11-01T09:15:00Z' -> 2026-11-01."""
    match = MONTHLY_DATE.fullmatch(raw) if isinstance(raw, str) else None
    if match is None:
        raise ResponseValidationError(f"{where} is not a monthly date: {raw!r}.")
    try:
        return date(int(match[1]), int(match[2]), 1)
    except ValueError as error:
        raise ResponseValidationError(
            f"{where} is not a monthly date: {raw!r}."
        ) from error


def _check_limits(series: dict[str, object], first: date, last: date) -> None:
    """fechaInicio and fechaFin must be the first and last period received.

    They are the limits of the whole series, not of the range received
    (checked on 2026-12-23: with rango=30M the first date is 2024-05 and
    fechaInicio is still 1991-11). With rule R9, a cut history would delete
    the missing periods.

    - Detected: a response cut at the start or at the end.
    - NOT detected: a month missing in the middle, or a history cut by the
      Banco de España itself if it also changes fechaInicio or fechaFin.
    """
    for field, received in (("fechaInicio", first), ("fechaFin", last)):
        declared = _period(series.get(field), field)
        if declared != received:
            raise ResponseValidationError(
                f"History is cut: {field} is {declared}, "
                f"but the response gives {received}."
            )
