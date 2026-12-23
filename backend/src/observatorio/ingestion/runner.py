"""Run the ingestion of the whole catalogue, series by series (ADR-014).

Each series is downloaded, validated and stored in its own transaction. How a
series is downloaded and validated is up to the reader of its source
(readers.py); the runner only stores the result. If a
series fails (download, validation or database), nothing of it is stored, the
other series go on, and the run reports the failure.
"""

import logging
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from observatorio.ingestion.catalogue import CatalogueEntry
from observatorio.ingestion.readers import read_series
from observatorio.ingestion.sources import (
    DownloadError,
    Fetch,
    ResponseValidationError,
)
from observatorio.storage.repository import (
    ObservationData,
    SyncResult,
    get_or_create_series,
    sync_observations,
)

logger = logging.getLogger(__name__)

Clock = Callable[[], datetime]


@dataclass(frozen=True)
class SeriesOutcome:
    """Result of one series: the changes if it was stored, or the error."""

    source_code: str
    result: SyncResult | None
    error: str | None


def utc_now() -> datetime:
    """Current time in UTC."""
    return datetime.now(UTC)


def run_ingestion(
    engine: Engine,
    catalogue: Sequence[CatalogueEntry],
    fetch: Fetch,
    clock: Clock = utc_now,
) -> list[SeriesOutcome]:
    """Ingest every catalogue entry; never stops at the first failure."""
    outcomes = [_ingest_series(engine, entry, fetch, clock) for entry in catalogue]
    failed = [outcome for outcome in outcomes if outcome.error is not None]
    logger.info(
        "Ingestion finished: %d series stored, %d failed.",
        len(outcomes) - len(failed),
        len(failed),
    )
    return outcomes


def _ingest_series(
    engine: Engine, entry: CatalogueEntry, fetch: Fetch, clock: Clock
) -> SeriesOutcome:
    code = entry.source_code
    fetched_at = clock()
    try:
        response = read_series(entry, fetch)
        with Session(engine) as session, session.begin():
            series = get_or_create_series(session, entry.source, code, entry.frequency)
            series.source_updated_at = response.updated
            series.last_fetched_at = fetched_at
            result = sync_observations(
                session,
                series,
                [
                    ObservationData(item.period, item.value, item.flag)
                    for item in response.observations
                ],
                fetched_at,
            )
    except (
        DownloadError,
        ResponseValidationError,
        SQLAlchemyError,
        ValueError,
    ) as error:
        logger.error("Series %s FAILED, nothing stored: %s", code, error)
        return SeriesOutcome(code, None, str(error))

    for period in result.deleted_periods:
        logger.warning(
            "Series %s: period %s deleted (no longer in the source).", code, period
        )
    logger.info(
        "Series %s stored: %d inserted, %d revised, %d deleted, %d unchanged.",
        code,
        result.inserted,
        result.revised,
        len(result.deleted_periods),
        result.unchanged,
    )
    return SeriesOutcome(code, result, None)
