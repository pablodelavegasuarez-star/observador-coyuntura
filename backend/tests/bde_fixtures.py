"""Real Banco de España responses saved as fixtures.

Source: Banco de España (https://www.bde.es), statistics web service (API),
request listaSeries. Its legal notice authorises the distribution or
reproduction of the information if it is done faithfully, without altering the
contents, and citing the Banco de España as the source
(https://www.bde.es/wbe/es/pie/aviso-legal/, inventory §2.2). The files are
the exact bodies received, only decompressed (the server always sends gzip).

All files downloaded on 2026-12-23 with idioma=es:
- D_G2B1I0ZP_full.json: rango=MAX, #19 10-year bond (BE_2_10.10), 421 months,
  1991-11 to 2026-11.
- DCF_household_financing_rate_full.json: rango=MAX, #20 household financing,
  annual rate (BE_3_21.3), 371 months, 1995-12 to 2026-10.
- D_BEEA2020_full.json: rango=MAX, #22 doubtful loans ratio (BE_4_3.12), 550
  months, 1980-12 to 2026-09.
- D_G2B1F0ZN_full.json: rango=MAX, not in the catalogue. Saved because it has a
  real missing value: 1987-10 comes as null.
- D_G2B1I0ZP_30M.json: rango=30M. Only for tests: a real cut response, whose
  fechaInicio is still the start of the whole series.
- two_series_30M.json: rango=30M, two codes in one request, two series back.
- unknown_series.json: body of the HTTP 412 for a code that does not exist.

Prepared cases are built by editing a copy in memory in each test.
"""

import json
from pathlib import Path
from typing import Any

from observatorio.ingestion.catalogue import BdeEntry, load_catalogue

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "bde"
BOND_CODE = "D_G2B1I0ZP"
FINANCING_CODE = "DCF_M.N.ES.W0.S1M.S1.N.L.LE.FD.T._Z.XDC._T.M.V.TVA._T"
DOUBTFUL_CODE = "D_BEEA2020"
FULL = {
    BOND_CODE: "D_G2B1I0ZP_full.json",
    FINANCING_CODE: "DCF_household_financing_rate_full.json",
    DOUBTFUL_CODE: "D_BEEA2020_full.json",
}
WITH_NULL = "D_G2B1F0ZN_full.json"
CUT = "D_G2B1I0ZP_30M.json"
TWO_SERIES = "two_series_30M.json"
UNKNOWN = "unknown_series.json"


def read_fixture(name: str) -> bytes:
    """Raw bytes of a fixture file."""
    return (FIXTURES / name).read_bytes()


def load_bond() -> list[dict[str, Any]]:
    """The real response of the bond, ready to be edited into a prepared case."""
    document: list[dict[str, Any]] = json.loads(read_fixture(FULL[BOND_CODE]))
    return document


def dump(document: object) -> bytes:
    """A (possibly edited) response back to bytes."""
    return json.dumps(document, ensure_ascii=False).encode("utf-8")


def bde_entry(code: str) -> BdeEntry:
    """The real catalogue entry of a Banco de España series."""
    for entry in load_catalogue():
        if isinstance(entry, BdeEntry) and entry.code == code:
            return entry
    raise LookupError(f"No catalogue entry {code}.")
