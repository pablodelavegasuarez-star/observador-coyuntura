"""Manual entry point: python -m observatorio.ingestion

Downloads every series of the catalogue and stores it in the database given
by DATABASE_URL. Exits with code 1 if any series failed, so a scheduled run
turns red (ADR-014).
"""

import logging
import sys

from observatorio.ingestion.catalogue import load_catalogue
from observatorio.ingestion.retry import with_retries
from observatorio.ingestion.runner import SeriesOutcome, run_ingestion
from observatorio.ingestion.sources import download
from observatorio.storage.database import create_database_engine, read_database_url


def exit_code(outcomes: list[SeriesOutcome]) -> int:
    """0 if every series was stored, 1 otherwise."""
    return 1 if any(outcome.error is not None for outcome in outcomes) else 0


def main() -> int:
    """Run the ingestion once and return the process exit code."""
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s"
    )
    engine = create_database_engine(read_database_url())
    try:
        outcomes = run_ingestion(engine, load_catalogue(), with_retries(download))
    finally:
        engine.dispose()
    return exit_code(outcomes)


if __name__ == "__main__":
    sys.exit(main())
