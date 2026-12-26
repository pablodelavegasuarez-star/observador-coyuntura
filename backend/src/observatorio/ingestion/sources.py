"""What every source reader shares: result types, errors, JSON reading and download.

This module imports no source module (eurostat, ine, bde), so they can all import it
without a circular import. The choice of reader per catalogue entry lives in
readers.py.
"""

import gzip
import http.client
import json
import urllib.error
import urllib.request
import zlib
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from email.message import Message
from urllib.parse import urlsplit

# Explicit timeout per request (ADR-014). It limits each wait for the network, not
# the whole download. download() makes a single attempt; the retries are in retry.py.
TIMEOUT_SECONDS = 30

# A download function: URL in, response body out. Production uses
# download(); the tests inject one that reads fixtures (no network).
Fetch = Callable[[str], bytes]


class DownloadError(Exception):
    """The series could not be downloaded."""


class TransientDownloadError(DownloadError):
    """The download failed for a reason that may pass, so it can be retried."""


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
    """A validated response for one series.

    updated is the last update date given by the source; None if it gives none.
    """

    updated: datetime | None
    observations: tuple[SourceObservation, ...]


def download(url: str) -> bytes:
    """GET the URL once, with an explicit timeout; raise DownloadError on any failure.

    HTTP 5xx, HTTP 429, a timeout, a network error, a response cut halfway or one
    that is not valid HTTP raise TransientDownloadError. Any other HTTP error and a
    damaged gzip body do not.
    """
    host = urlsplit(url).hostname
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            body: bytes = response.read()
            return _decompress(body, response.headers)
    except urllib.error.HTTPError as error:
        try:
            detail_body = _decompress(error.read(), error.headers)
        except (DownloadError, http.client.HTTPException, OSError):
            detail_body = b"(unreadable body)"
        detail = detail_body.decode("utf-8", errors="replace")[:500]
        transient = error.code >= 500 or error.code == 429
        error_type = TransientDownloadError if transient else DownloadError
        raise error_type(f"HTTP {error.code} from {host}: {detail}") from error
    except (http.client.HTTPException, OSError) as error:
        # URLError and TimeoutError are kinds of OSError.
        raise TransientDownloadError(f"Download failed: {error}") from error


def _decompress(body: bytes, headers: Message) -> bytes:
    """The body without its gzip compression, if the response declares it.

    The Banco de España always answers in gzip, even when it is not requested
    (checked on 2026-12-23), and urllib does not decompress. A damaged body is
    a failed download.
    """
    if headers.get("Content-Encoding", "").strip().lower() != "gzip":
        return body
    try:
        return gzip.decompress(body)
    except (OSError, EOFError, zlib.error) as error:
        raise DownloadError(f"Damaged gzip body: {error}") from error


def load_json(payload: bytes) -> object:
    """Parse a JSON body: numbers with decimals as Decimal, repeated keys rejected."""

    def reject_duplicates(pairs: list[tuple[str, object]]) -> dict[str, object]:
        keys = [key for key, _ in pairs]
        repeated = sorted({key for key in keys if keys.count(key) > 1})
        if repeated:
            raise ResponseValidationError(f"Response repeats the keys {repeated}.")
        return dict(pairs)

    try:
        document: object = json.loads(
            payload, parse_float=Decimal, object_pairs_hook=reject_duplicates
        )
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ResponseValidationError(f"Response is not valid JSON: {error}") from error
    return document


def number(value: object, where: str) -> Decimal | None:
    """A JSON number as Decimal; None for null; anything else is rejected."""
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, Decimal | int):
        raise ResponseValidationError(f"{where} is not a number: {value!r}.")
    return Decimal(value)
