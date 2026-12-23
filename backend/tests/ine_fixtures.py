"""Real INE responses saved as fixtures.

Source: INE, Instituto Nacional de Estadística (https://www.ine.es), API
Tempus3. The INE allows reuse citing the source and the date of the last
update (https://www.ine.es/dyngs/AYU/index.htm?cid=125, inventory §2.2).

Operation ETDP (Estadística de Transmisiones de Derechos de la Propiedad),
table 6150, last updated by the INE on 2026-12-16 09:00 CET
(Ultima_Modificacion). All files downloaded on 2026-12-23:
- ETDP1826_full.json: DATOS_SERIE/ETDP1826?date=19000101:&det=2, the whole
  history as the ingestion downloads it (238 months, 2007-01 to 2026-10).
- ETDP1826_empty.json: DATOS_SERIE/ETDP1826?date=20990101:&det=2, the real
  answer when there is no data (HTTP 200, "Data": []).
- TABLAS_OPERACION_ETDP.json: TABLAS_OPERACION/ETDP, the tables of the
  operation with their last update.

Not saved: the answer to a series code that does not exist (HTTP 500 with the
INE's HTML error page), because download() rejects any HTTP error whatever its
body; tests/test_ine.py simulates it.

Prepared cases are built by editing a copy of a real response in each test.
"""

import json
from pathlib import Path
from typing import Any

from observatorio.ingestion.catalogue import IneEntry, load_catalogue

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "ine"
DATA = "ETDP1826_full.json"
EMPTY = "ETDP1826_empty.json"
TABLES = "TABLAS_OPERACION_ETDP.json"


def read_fixture(name: str) -> bytes:
    """Raw bytes of a fixture file."""
    return (FIXTURES / name).read_bytes()


def load_data() -> dict[str, Any]:
    """The real ETDP1826 response, ready to be edited into a prepared case."""
    document: dict[str, Any] = json.loads(read_fixture(DATA))
    return document


def load_tables() -> list[dict[str, Any]]:
    """The real table list of ETDP, ready to be edited into a prepared case."""
    tables: list[dict[str, Any]] = json.loads(read_fixture(TABLES))
    return tables


def dump(document: dict[str, Any] | list[dict[str, Any]]) -> bytes:
    """A (possibly edited) response back to bytes."""
    return json.dumps(document, ensure_ascii=False).encode("utf-8")


def home_sales_entry() -> IneEntry:
    """The real catalogue entry of ETDP1826."""
    for entry in load_catalogue():
        if isinstance(entry, IneEntry) and entry.code == "ETDP1826":
            return entry
    raise LookupError("No catalogue entry ETDP1826.")
