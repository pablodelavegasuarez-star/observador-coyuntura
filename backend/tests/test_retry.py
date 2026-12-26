"""Retries of a download that fails for a passing reason (no network, no real waits)."""

import http.client
import io
import logging
import urllib.error
import urllib.request
from email.message import Message
from typing import NoReturn

import pytest

from observatorio.ingestion.retry import MAX_RETRY_SECONDS, with_retries
from observatorio.ingestion.sources import (
    TIMEOUT_SECONDS,
    DownloadError,
    Fetch,
    TransientDownloadError,
    download,
)

URL = "https://example.test/series"
BODY = b"{}"


class FakeTime:
    """A clock that only moves when the code sleeps or a request takes time."""

    def __init__(self) -> None:
        self.now = 1000.0
        self.pauses: list[float] = []

    def sleep(self, seconds: float) -> None:
        self.pauses.append(seconds)
        self.now += seconds

    def clock(self) -> float:
        return self.now


class FakeSource:
    """A download that gives the answers in order and repeats the last one."""

    def __init__(
        self, time: FakeTime, *answers: bytes | Exception, seconds: float = 0
    ) -> None:
        self._time = time
        self._answers = answers
        self._seconds = seconds
        self.calls = 0

    def __call__(self, url: str) -> bytes:
        answer = self._answers[min(self.calls, len(self._answers) - 1)]
        self.calls += 1
        self._time.now += self._seconds
        if isinstance(answer, Exception):
            raise answer
        return answer


def _retrying(fetch: Fetch, time: FakeTime) -> Fetch:
    return with_retries(fetch, sleep=time.sleep, clock=time.clock)


def test_success_at_the_first_attempt_does_not_wait() -> None:
    time = FakeTime()
    source = FakeSource(time, BODY)
    assert _retrying(source, time)(URL) == BODY
    assert (source.calls, time.pauses) == (1, [])


def test_recovers_at_the_second_attempt(caplog: pytest.LogCaptureFixture) -> None:
    time = FakeTime()
    source = FakeSource(time, TransientDownloadError("HTTP 500"), BODY)

    with caplog.at_level(logging.WARNING):
        assert _retrying(source, time)(URL) == BODY

    assert (source.calls, time.pauses) == (2, [5])
    assert [record.levelname for record in caplog.records] == ["WARNING"]
    assert URL in caplog.text
    assert "HTTP 500" in caplog.text
    assert "attempt 1 of 3" in caplog.text


def test_gives_up_after_three_attempts(caplog: pytest.LogCaptureFixture) -> None:
    time = FakeTime()
    source = FakeSource(
        time,
        TransientDownloadError("first"),
        TransientDownloadError("second"),
        TransientDownloadError("third"),
    )

    with (
        caplog.at_level(logging.WARNING),
        pytest.raises(DownloadError, match="third"),
    ):
        _retrying(source, time)(URL)

    assert (source.calls, time.pauses) == (3, [5, 20])
    assert len(caplog.records) == 2


def test_permanent_failure_is_not_retried() -> None:
    time = FakeTime()
    source = FakeSource(time, DownloadError("HTTP 404"))
    with pytest.raises(DownloadError, match="404"):
        _retrying(source, time)(URL)
    assert (source.calls, time.pauses) == (1, [])


def test_permanent_failure_in_a_retry_stops_the_retries() -> None:
    time = FakeTime()
    source = FakeSource(time, TransientDownloadError("500"), DownloadError("HTTP 404"))
    with pytest.raises(DownloadError, match="404"):
        _retrying(source, time)(URL)
    assert (source.calls, time.pauses) == (2, [5])


@pytest.mark.parametrize("seconds", [0, TIMEOUT_SECONDS])
def test_maximum_is_shared_by_the_whole_run(
    caplog: pytest.LogCaptureFixture, seconds: float
) -> None:
    # A source that is down, failing at once or after the whole timeout.
    time = FakeTime()
    source = FakeSource(time, TransientDownloadError("down"), seconds=seconds)
    fetch = _retrying(source, time)
    series = 25
    start = time.now

    with caplog.at_level(logging.WARNING):
        for _ in range(series):
            with pytest.raises(DownloadError, match="down"):
                fetch(URL)

    retry_seconds = time.now - start - series * seconds
    assert 0 < retry_seconds <= MAX_RETRY_SECONDS
    assert series < source.calls < series * 3
    assert "Not retried" in caplog.text

    # Once the maximum is used up, a series still gets its first attempt.
    calls, pauses = source.calls, len(time.pauses)
    with pytest.raises(DownloadError):
        fetch(URL)
    assert (source.calls, len(time.pauses)) == (calls + 1, pauses)


def test_first_attempts_do_not_use_up_the_maximum() -> None:
    time = FakeTime()
    slow = FakeSource(
        time, *[BODY] * 25, TransientDownloadError("500"), BODY, seconds=30
    )
    fetch = _retrying(slow, time)
    for _ in range(26):
        assert fetch(URL) == BODY
    assert time.pauses == [5]


# --- Which failures of download() are transient -----------------------------------


def _fail(monkeypatch: pytest.MonkeyPatch, error: Exception) -> None:
    def urlopen(request: urllib.request.Request, timeout: float) -> NoReturn:
        raise error

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)


def _http_error(code: int) -> urllib.error.HTTPError:
    return urllib.error.HTTPError(URL, code, "", Message(), io.BytesIO(b"detail"))


@pytest.mark.parametrize(
    "error",
    [
        _http_error(500),
        _http_error(503),
        _http_error(429),
        TimeoutError("timed out"),
        urllib.error.URLError("name not resolved"),
        ConnectionResetError("reset"),
        http.client.IncompleteRead(b"cut", 100),
        http.client.BadStatusLine("not HTTP"),
    ],
    ids=repr,
)
def test_transient_failures(monkeypatch: pytest.MonkeyPatch, error: Exception) -> None:
    _fail(monkeypatch, error)
    with pytest.raises(TransientDownloadError):
        download(URL)


@pytest.mark.parametrize("code", [400, 404, 412])
def test_other_client_errors_are_permanent(
    monkeypatch: pytest.MonkeyPatch, code: int
) -> None:
    _fail(monkeypatch, _http_error(code))
    with pytest.raises(DownloadError, match=f"HTTP {code}") as caught:
        download(URL)
    assert not isinstance(caught.value, TransientDownloadError)


@pytest.mark.parametrize(
    "failure", [http.client.IncompleteRead(b"cut"), TimeoutError("timed out")]
)
def test_http_error_whose_body_cannot_be_read(
    monkeypatch: pytest.MonkeyPatch, failure: Exception
) -> None:
    class BrokenBody(io.BytesIO):
        def read(self, size: int | None = -1, /) -> bytes:
            raise failure

    _fail(monkeypatch, urllib.error.HTTPError(URL, 500, "", Message(), BrokenBody(b"")))
    with pytest.raises(TransientDownloadError, match="HTTP 500"):
        download(URL)
