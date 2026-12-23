"""Download and validate one series from the Eurostat Statistics API (JSON-stat 2.0).

API: https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/api-statistics
Format: https://json-stat.org/full/

The parser is a pure function: bytes in, observations out (or a
ResponseValidationError). It knows nothing about the database.
"""

import json
import re
import urllib.error
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from math import prod
from urllib.parse import urlencode

from observatorio.ingestion.catalogue import CatalogueEntry

BASE_URL = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
# Explicit timeout per request (ADR-014). No retries: the daily run repeats on
# its own, and a failure turns the run red.
TIMEOUT_SECONDS = 30
TIME_DIMENSION = "time"
MONTHLY_PERIOD = re.compile(r"^(\d{4})-(0[1-9]|1[0-2])$")
# Quarterly periods as Eurostat returns them, e.g. 2026-Q3. The API guide does
# not document this format: it was checked in the real responses of every
# quarterly series of the catalogue on 2026-12-23.
QUARTERLY_PERIOD = re.compile(r"^(\d{4})-Q([1-4])$")

# A download function: URL in, response body out. Production uses
# download(); the tests inject one that reads fixtures (no network).
Fetch = Callable[[str], bytes]


class DownloadError(Exception):
    """The series could not be downloaded."""


class ResponseValidationError(Exception):
    """The response does not pass the structural validation."""


@dataclass(frozen=True)
class SourceObservation:
    """One period as published: value None when the source gives no value."""

    period: date
    value: Decimal | None
    flag: str | None


@dataclass(frozen=True)
class SourceSeries:
    """A validated response for one series."""

    updated: datetime
    observations: tuple[SourceObservation, ...]


def build_url(entry: CatalogueEntry) -> str:
    """URL of one series: one filter per catalogue dimension.

    NEVER add a time filter (time, time_period, sinceTimePeriod,
    untilTimePeriod, lastTimePeriod or similar). Rule R9 deletes the stored
    periods that are no longer in the response, so a response cut by time
    would delete the rest of the history. The ingestion always asks for the
    whole series; tests/test_eurostat.py checks it for every catalogue entry.
    """
    query = [("format", "JSON"), ("lang", "EN"), *entry.dimensions]
    return f"{BASE_URL}{entry.dataset}?{urlencode(query)}"


def download(url: str) -> bytes:
    """GET the URL with an explicit timeout; raise DownloadError on any failure."""
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            body: bytes = response.read()
            return body
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")[:500]
        raise DownloadError(f"HTTP {error.code} from Eurostat: {detail}") from error
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        raise DownloadError(f"Download failed: {error}") from error


def parse_response(payload: bytes, entry: CatalogueEntry) -> SourceSeries:
    """Validate a JSON-stat response for one series and extract its observations.

    Rules for missing values (decided by Pablo, rule R9 of the specification):
    - a null in "value", or an index that has a flag in "status" but no entry
      in "value" (the ":" of Eurostat), gives a row with an empty value and
      its flag, if any;
    - an index with no value and no flag gives no row at all (for example the
      periods before the series starts, such as 1983-01 to 1986-03).
    Numbers are read as Decimal, never as float.
    """
    document = _load_json(payload)
    _reject_error_bodies(document)

    if document.get("class") != "dataset" or document.get("version") != "2.0":
        raise ResponseValidationError("Response is not a JSON-stat 2.0 dataset.")
    updated = _parse_updated(document.get("updated"))

    ids = document.get("id")
    sizes = document.get("size")
    dimensions = document.get("dimension")
    if (
        not isinstance(ids, list)
        or not all(isinstance(name, str) for name in ids)
        or not isinstance(sizes, list)
        or not all(isinstance(size, int) for size in sizes)
        or len(ids) != len(sizes)
        or not isinstance(dimensions, dict)
    ):
        raise ResponseValidationError("Response has malformed id, size or dimension.")

    requested = dict(entry.dimensions)
    expected_names = {*requested, TIME_DIMENSION}
    if set(ids) != expected_names or len(ids) != len(expected_names):
        raise ResponseValidationError(
            f"Response dimensions {ids} do not match the catalogue "
            f"{sorted(expected_names)}."
        )

    for name, size in zip(ids, sizes, strict=True):
        if name == TIME_DIMENSION:
            continue
        codes = list(_category_index(dimensions, name, size))
        if codes != [requested[name]]:
            raise ResponseValidationError(
                f"Dimension {name}: expected only {requested[name]!r}, got {codes}."
            )

    time_position = ids.index(TIME_DIMENSION)
    periods = _parse_periods(
        _category_index(dimensions, TIME_DIMENSION, sizes[time_position]),
        entry.frequency,
    )
    # Every dimension except time has size 1, so the flat index (row-major
    # order, last dimension fastest) is the time position times the size of
    # the dimensions after it.
    stride = prod(sizes[time_position + 1 :])
    total = prod(sizes)

    values = _sparse(document.get("value"), "value", total)
    flags = _sparse(document.get("status", {}), "status", total)

    observations = []
    for index in sorted(values.keys() | flags.keys()):
        flag = flags.get(index)
        if flag is not None and (not isinstance(flag, str) or not flag):
            raise ResponseValidationError(
                f"Flag at index {index} is not a text: {flag!r}."
            )
        observations.append(
            SourceObservation(
                period=periods[index // stride],
                value=_number(values.get(index), index),
                flag=flag,
            )
        )

    if not observations:
        raise ResponseValidationError(
            f"Response has no observations for {entry.source_code}."
        )
    return SourceSeries(updated=updated, observations=tuple(observations))


def _load_json(payload: bytes) -> dict[str, object]:
    def reject_duplicates(pairs: list[tuple[str, object]]) -> dict[str, object]:
        keys = [key for key, _ in pairs]
        repeated = sorted({key for key in keys if keys.count(key) > 1})
        if repeated:
            raise ResponseValidationError(f"Response repeats the keys {repeated}.")
        return dict(pairs)

    try:
        document = json.loads(
            payload, parse_float=Decimal, object_pairs_hook=reject_duplicates
        )
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ResponseValidationError(f"Response is not valid JSON: {error}") from error
    if not isinstance(document, dict):
        raise ResponseValidationError("Response is not a JSON object.")
    return document


def _reject_error_bodies(document: dict[str, object]) -> None:
    # Documented bodies: {"error": {...}} and, for large requests,
    # {"warning": {"status": 413, "label": "ASYNCHRONOUS_RESPONSE..."}}.
    for key in ("error", "warning"):
        if key in document:
            raise ResponseValidationError(f"Eurostat returned {key}: {document[key]}")


def _parse_updated(raw: object) -> datetime:
    if not isinstance(raw, str):
        raise ResponseValidationError("Response has no 'updated' date.")
    try:
        updated = datetime.fromisoformat(raw)
    except ValueError as error:
        raise ResponseValidationError(f"Invalid 'updated' date: {raw!r}.") from error
    if updated.tzinfo is None:
        raise ResponseValidationError(f"'updated' date has no time zone: {raw!r}.")
    return updated


def _category_index(
    dimensions: dict[object, object], name: str, size: int
) -> dict[str, int]:
    """Category codes of a dimension, checked to fill positions 0..size-1."""
    dimension = dimensions.get(name)
    category = dimension.get("category") if isinstance(dimension, dict) else None
    index = category.get("index") if isinstance(category, dict) else None
    if not isinstance(index, dict) or not all(
        isinstance(position, int) and not isinstance(position, bool)
        for position in index.values()
    ):
        raise ResponseValidationError(f"Dimension {name} has no valid category index.")
    if sorted(index.values()) != list(range(size)):
        raise ResponseValidationError(
            f"Dimension {name}: category positions do not match its size {size}."
        )
    return {code: position for code, position in index.items()}


def _parse_periods(index: dict[str, int], frequency: str) -> list[date]:
    """First day of each period, by position (2026-07 and 2026-Q3 -> 2026-07-01).

    Each frequency only accepts its own format: a quarter in a monthly series,
    or a month in a quarterly one, rejects the whole response.
    """
    if frequency not in ("M", "Q"):
        raise ResponseValidationError(f"Frequency {frequency!r} is not supported.")
    periods: list[date | None] = [None] * len(index)
    for code, position in index.items():
        periods[position] = _period_start(code, frequency)
    if len(set(periods)) != len(periods):
        raise ResponseValidationError("Response repeats a period.")
    return [period for period in periods if period is not None]


def _period_start(code: str, frequency: str) -> date:
    """First day of one period code of the given frequency."""
    if frequency == "M":
        month = MONTHLY_PERIOD.match(code)
        if month is None:
            raise ResponseValidationError(f"Period {code!r} is not a month (YYYY-MM).")
        return date(int(month[1]), int(month[2]), 1)
    quarter = QUARTERLY_PERIOD.match(code)
    if quarter is None:
        raise ResponseValidationError(f"Period {code!r} is not a quarter (YYYY-Qn).")
    return date(int(quarter[1]), 3 * int(quarter[2]) - 2, 1)


def _sparse(raw: object, name: str, total: int) -> dict[int, object]:
    """A sparse JSON-stat object keyed by flat index, as {index: content}."""
    if not isinstance(raw, dict):
        raise ResponseValidationError(f"'{name}' is not an object keyed by index.")
    result: dict[int, object] = {}
    for key, content in raw.items():
        if not isinstance(key, str) or not key.isdecimal() or int(key) >= total:
            raise ResponseValidationError(f"'{name}' has an invalid index {key!r}.")
        result[int(key)] = content
    return result


def _number(value: object, index: int) -> Decimal | None:
    """A JSON number as Decimal; None for null; anything else is rejected."""
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, Decimal | int):
        raise ResponseValidationError(
            f"Value at index {index} is not a number: {value!r}."
        )
    return Decimal(value)
