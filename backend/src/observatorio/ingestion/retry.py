"""Retries of the downloads that fail for a passing reason (ADR-014).

with_retries() wraps a download function in another one with the same signature,
so the readers and the runner do not know that there are retries.
"""

import logging
import time
from collections.abc import Callable

from observatorio.ingestion.sources import (
    TIMEOUT_SECONDS,
    Fetch,
    TransientDownloadError,
)

logger = logging.getLogger(__name__)

# Pause before each retry: three attempts per download in total.
RETRY_PAUSES_SECONDS = (5, 20)

# Maximum for the pauses and the retries of the whole run, so that a source that
# is down does not make it endless. The first attempts do not count.
MAX_RETRY_SECONDS = 180


def with_retries(
    fetch: Fetch,
    sleep: Callable[[float], None] = time.sleep,
    clock: Callable[[], float] = time.monotonic,
) -> Fetch:
    """The same download with retries after a TransientDownloadError.

    Call it once per run: the function it returns keeps the time spent, shared by
    all its downloads. When the attempts or the time run out, it raises the last
    error, and the series fails like with any other download error.
    """
    attempts = len(RETRY_PAUSES_SECONDS) + 1
    spent = 0.0

    def fetch_with_retries(url: str) -> bytes:
        nonlocal spent
        try:
            return fetch(url)
        except TransientDownloadError as error:
            failure = error

        for attempt, pause in enumerate(RETRY_PAUSES_SECONDS, start=1):
            # Only retry if the pause and a request that times out still fit.
            if spent + pause + TIMEOUT_SECONDS > MAX_RETRY_SECONDS:
                logger.warning(
                    "Not retried, the run has used up its %d s for retries "
                    "(attempt %d of %d failed): %s: %s",
                    MAX_RETRY_SECONDS,
                    attempt,
                    attempts,
                    url,
                    failure,
                )
                break
            logger.warning(
                "Download failed (attempt %d of %d), retrying in %d s: %s: %s",
                attempt,
                attempts,
                pause,
                url,
                failure,
            )
            started = clock()
            try:
                sleep(pause)
                return fetch(url)
            except TransientDownloadError as error:
                failure = error
            finally:
                spent += clock() - started
        raise failure

    return fetch_with_retries
