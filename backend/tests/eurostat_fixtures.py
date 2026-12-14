"""Real Eurostat responses saved as fixtures (public data, downloaded 2026-12-14).

- une_rt_m_TOTAL_T_full.json: whole history of the headline series.
- une_rt_m_*_since_2025-01.json: the four series cut with sinceTimePeriod.
  Only for tests: the ingestion never uses time filters (rule R9).
- une_rt_m_unknown_unit.json: real answer to unit=XXX (HTTP 200, no data).

Prepared cases are built by editing a copy of a real response in each test.
"""

import json
from pathlib import Path
from typing import Any

from observatorio.ingestion.catalogue import CatalogueEntry, load_catalogue

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "eurostat"


def read_fixture(name: str) -> bytes:
    """Raw bytes of a fixture file."""
    return (FIXTURES / name).read_bytes()


def load_fixture(name: str) -> dict[str, Any]:
    """A fixture as a dict, ready to be edited into a prepared case."""
    document: dict[str, Any] = json.loads(read_fixture(name))
    return document


def dump(document: dict[str, Any]) -> bytes:
    """A (possibly edited) response back to bytes."""
    return json.dumps(document).encode("utf-8")


def catalogue_entry(age: str, sex: str) -> CatalogueEntry:
    """The real catalogue entry for one unemployment series."""
    for entry in load_catalogue():
        values = dict(entry.dimensions)
        if values["age"] == age and values["sex"] == sex:
            return entry
    raise LookupError(f"No catalogue entry for age={age}, sex={sex}.")


def recent_fixture_name(entry: CatalogueEntry) -> str:
    """Name of the cut fixture of a catalogue entry."""
    values = dict(entry.dimensions)
    return f"une_rt_m_{values['age']}_{values['sex']}_since_2025-01.json"
