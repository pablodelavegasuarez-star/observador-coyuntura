"""Which reader handles each catalogue entry.

Every source offers one function, read_series(entry, fetch), that downloads
and validates one series, however many requests it needs, and returns a
SourceSeries. The runner only calls read_series below and knows nothing about
the sources.

The choice is made by entry type rather than with a dict of functions so that
the type checker knows each reader receives its own kind of entry.
"""

from typing import assert_never

from observatorio.ingestion import bde, eurostat, ine
from observatorio.ingestion.catalogue import (
    BdeEntry,
    CatalogueEntry,
    EurostatEntry,
    IneEntry,
)
from observatorio.ingestion.sources import Fetch, SourceSeries


def read_series(entry: CatalogueEntry, fetch: Fetch) -> SourceSeries:
    """Download and validate one series with the reader of its source."""
    if isinstance(entry, EurostatEntry):
        return eurostat.read_series(entry, fetch)
    if isinstance(entry, IneEntry):
        return ine.read_series(entry, fetch)
    if isinstance(entry, BdeEntry):
        return bde.read_series(entry, fetch)
    assert_never(entry)
