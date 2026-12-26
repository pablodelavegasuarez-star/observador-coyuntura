"""Shared download: gzip bodies, also in errors (no network)."""

import gzip
import io
import urllib.error
import urllib.request
from email.message import Message
from typing import Self

import pytest
from bde_fixtures import UNKNOWN, read_fixture

from observatorio.ingestion.sources import (
    DownloadError,
    TransientDownloadError,
    download,
)

URL = "https://app.bde.es/bierest/resources/srdatosapp/listaSeries"
BODY = b'[{"serie": "D_G2B1I0ZP"}]'


def _headers(encoding: str | None) -> Message:
    headers = Message()
    if encoding is not None:
        headers["Content-Encoding"] = encoding
    return headers


class FakeResponse:
    """The part of an HTTP response that download() uses."""

    def __init__(self, body: bytes, encoding: str | None) -> None:
        self.headers = _headers(encoding)
        self._body = body

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_: object) -> None:
        return None

    def read(self) -> bytes:
        return self._body


def _answer(monkeypatch: pytest.MonkeyPatch, body: bytes, encoding: str | None) -> None:
    def urlopen(request: urllib.request.Request, timeout: float) -> FakeResponse:
        return FakeResponse(body, encoding)

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)


@pytest.mark.parametrize("encoding", ["gzip", "GZIP"])
def test_gzip_body_is_decompressed(
    monkeypatch: pytest.MonkeyPatch, encoding: str
) -> None:
    _answer(monkeypatch, gzip.compress(BODY), encoding)
    assert download(URL) == BODY


@pytest.mark.parametrize("encoding", [None, "identity"])
def test_plain_body_is_returned_as_it_is(
    monkeypatch: pytest.MonkeyPatch, encoding: str | None
) -> None:
    _answer(monkeypatch, BODY, encoding)
    assert download(URL) == BODY


@pytest.mark.parametrize(
    "body",
    [
        b"not gzip",
        gzip.compress(BODY)[:-10],  # cut
        gzip.compress(BODY)[:10] + b"\xff" * 20,  # damaged
    ],
)
def test_damaged_gzip_fails_the_download(
    monkeypatch: pytest.MonkeyPatch, body: bytes
) -> None:
    _answer(monkeypatch, body, "gzip")
    with pytest.raises(DownloadError, match="gzip") as caught:
        download(URL)
    # Not retried (ADR-014): the answer arrived, but it is not valid.
    assert not isinstance(caught.value, TransientDownloadError)


@pytest.mark.parametrize("damaged", [False, True])
def test_http_error_with_gzip_body(
    monkeypatch: pytest.MonkeyPatch, damaged: bool
) -> None:
    # Real behaviour of the Banco de España for an unknown code (2026-12-23):
    # HTTP 412 with this JSON body, compressed.
    body = b"not gzip" if damaged else gzip.compress(read_fixture(UNKNOWN))

    def urlopen(request: urllib.request.Request, timeout: float) -> FakeResponse:
        raise urllib.error.HTTPError(
            request.full_url,
            412,
            "Precondition Failed",
            _headers("gzip"),
            io.BytesIO(body),
        )

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    # The status is always reported; the detail, only if it can be read.
    message = "HTTP 412 from app.bde.es"
    if not damaged:
        message += "(?s:.*)La serie D_NOEXISTE99 no existe"
    with pytest.raises(DownloadError, match=message):
        download(URL)
