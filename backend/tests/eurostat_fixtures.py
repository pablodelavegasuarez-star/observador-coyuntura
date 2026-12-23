"""Real Eurostat responses saved as fixtures.

Source: Eurostat (https://ec.europa.eu/eurostat). Reuse is authorised citing
the source (inventory, section 2.2). Each file names its dataset and its
download date below.

Dataset une_rt_m (unemployment, monthly), downloaded 2026-12-14:
- une_rt_m_TOTAL_T_full.json: whole history of the headline series.
- une_rt_m_*_since_2025-01.json: the four series cut with sinceTimePeriod.
  Only for tests: the ingestion never uses time filters (rule R9).
- une_rt_m_unknown_unit.json: real answer to unit=XXX (HTTP 200, no data).

Dataset namq_10_gdp (GDP, quarterly), downloaded 2026-12-23:
- namq_10_gdp_CLV20_MEUR_full.json: whole history of the GDP level series
  (Q.CLV20_MEUR.SCA.B1GQ.ES), as the ingestion downloads it.
- namq_10_gdp_CLV_PCH_PRE_full.json and namq_10_gdp_CLV_PCH_SM_full.json:
  whole history of the quarterly and yearly changes published by Eurostat,
  from the same update of the dataset as the level (2026-12-23 11:00 CET).

No business or consumer survey responses (ei_bs* datasets) are saved here:
their licence is pending (P3 of the inventory) and the repository is public.

Prepared cases are built by editing a copy of a real response in each test.
"""

import json
from pathlib import Path
from typing import Any

from observatorio.ingestion.catalogue import EurostatEntry, load_catalogue

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "eurostat"


def eurostat_catalogue() -> list[EurostatEntry]:
    """The Eurostat entries of the real catalogue, in file order."""
    return [entry for entry in load_catalogue() if isinstance(entry, EurostatEntry)]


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


def catalogue_entry(age: str, sex: str) -> EurostatEntry:
    """The real catalogue entry for one unemployment series."""
    for entry in eurostat_catalogue():
        values = dict(entry.dimensions)
        if values["age"] == age and values["sex"] == sex:
            return entry
    raise LookupError(f"No catalogue entry for age={age}, sex={sex}.")


def catalogue_entry_by_code(source_code: str) -> EurostatEntry:
    """The real catalogue entry with this source code."""
    for entry in eurostat_catalogue():
        if entry.source_code == source_code:
            return entry
    raise LookupError(f"No catalogue entry {source_code}.")


def recent_fixture_name(entry: EurostatEntry) -> str:
    """Name of the cut fixture of a catalogue entry."""
    values = dict(entry.dimensions)
    return f"une_rt_m_{values['age']}_{values['sex']}_since_2025-01.json"
