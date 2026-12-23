"""Series catalogue: the TOML file that lists what the ingestion downloads.

Each source identifies its series in its own way, so each one has its own
entry type. Every entry has a source, a frequency and the code stored in
series.source_code.
"""

import re
import tomllib
from dataclasses import dataclass
from importlib import resources
from typing import Literal

SUPPORTED_SOURCES = frozenset({"eurostat", "ine", "bde"})
FREQUENCIES = frozenset({"M", "Q"})
# A time dimension or filter would let a response cover only part of the
# history; with rule R9 the missing periods would then be deleted.
FORBIDDEN_DIMENSIONS = frozenset({"time", "time_period"})
# INE codes as they appear in Tempus3 URLs: letters and digits only, so that
# nothing in the catalogue can add a query parameter or a path to the URL.
INE_CODE = re.compile(r"^[A-Z0-9]+$")
# Banco de España codes: the same idea, plus dots and underscores. A comma
# would ask for several series. Some codes have other characters ("#", "%",
# "$"); none of ours does, so they are not accepted.
BDE_CODE = re.compile(r"^[A-Z0-9._]+$")


class CatalogueError(ValueError):
    """The catalogue file is not valid."""


@dataclass(frozen=True)
class EurostatEntry:
    """One Eurostat series: a dataset and one value per dimension."""

    dataset: str
    frequency: str
    # (dimension, value) pairs in the dataset's own order.
    dimensions: tuple[tuple[str, str], ...]
    source: Literal["eurostat"] = "eurostat"

    @property
    def source_code(self) -> str:
        """Code stored in series.source_code, e.g. une_rt_m.M.SA.TOTAL.PC_ACT.T.ES."""
        return ".".join([self.dataset, *(value for _, value in self.dimensions)])


@dataclass(frozen=True)
class IneEntry:
    """One INE series (API Tempus3): its code and the table that publishes it.

    The table gives the last update date (spec §8), read from the list of
    tables of the operation.
    """

    code: str
    operation: str
    table: int
    frequency: str
    source: Literal["ine"] = "ine"

    @property
    def source_code(self) -> str:
        """Code stored in series.source_code: the INE series code, e.g. ETDP1826."""
        return self.code


@dataclass(frozen=True)
class BdeEntry:
    """One Banco de España series, identified by its API code."""

    code: str
    frequency: str
    source: Literal["bde"] = "bde"

    @property
    def source_code(self) -> str:
        """Code stored in series.source_code: the API code, e.g. D_G2B1I0ZP."""
        return self.code


CatalogueEntry = EurostatEntry | IneEntry | BdeEntry


def load_catalogue() -> list[CatalogueEntry]:
    """Read the catalogue shipped with the package (catalogue.toml)."""
    text = (
        resources.files("observatorio.ingestion")
        .joinpath("catalogue.toml")
        .read_text(encoding="utf-8")
    )
    return parse_catalogue(text)


def parse_catalogue(text: str) -> list[CatalogueEntry]:
    """Parse and check the catalogue; raise CatalogueError with a clear message."""
    try:
        document = tomllib.loads(text)
    except tomllib.TOMLDecodeError as error:
        raise CatalogueError(f"Catalogue is not valid TOML: {error}") from error

    raw_entries = document.get("series")
    if not isinstance(raw_entries, list) or not raw_entries:
        raise CatalogueError("Catalogue must contain at least one [[series]] entry.")

    entries = [_parse_entry(position, raw) for position, raw in enumerate(raw_entries)]
    codes = [entry.source_code for entry in entries]
    duplicates = sorted({code for code in codes if codes.count(code) > 1})
    if duplicates:
        raise CatalogueError(f"Duplicate series in the catalogue: {duplicates}")
    return entries


def _parse_entry(position: int, raw: object) -> CatalogueEntry:
    where = f"Catalogue entry #{position + 1}"
    if not isinstance(raw, dict):
        raise CatalogueError(f"{where} is not a table.")
    if raw.get("source") == "ine":
        return _parse_ine_entry(where, raw)
    if raw.get("source") == "bde":
        return _parse_bde_entry(where, raw)
    # Anything else is read as Eurostat, which checks the keys first and then
    # rejects an unsupported source.
    return _parse_eurostat_entry(where, raw)


def _check_keys(where: str, raw: dict[str, object], expected: set[str]) -> None:
    if set(raw) != expected:
        raise CatalogueError(
            f"{where} must have exactly the keys {sorted(expected)}; "
            f"found {sorted(raw)}."
        )


def _frequency(raw: dict[str, object], where: str) -> str:
    frequency = _text(raw["frequency"], f"{where}: frequency")
    if frequency not in FREQUENCIES:
        raise CatalogueError(
            f"{where}: frequency must be one of {sorted(FREQUENCIES)}."
        )
    return frequency


def _parse_eurostat_entry(where: str, raw: dict[str, object]) -> EurostatEntry:
    _check_keys(where, raw, {"source", "dataset", "frequency", "dimensions"})
    source = _text(raw["source"], f"{where}: source")
    dataset = _text(raw["dataset"], f"{where}: dataset")
    if source not in SUPPORTED_SOURCES:
        raise CatalogueError(f"{where}: source {source!r} is not supported yet.")
    frequency = _frequency(raw, where)

    raw_dimensions = raw["dimensions"]
    if not isinstance(raw_dimensions, dict) or not raw_dimensions:
        raise CatalogueError(f"{where}: dimensions must be a non-empty table.")
    dimensions = tuple(
        (name, _text(value, f"{where}: dimension {name}"))
        for name, value in raw_dimensions.items()
    )
    names = [name for name, _ in dimensions]
    forbidden = sorted(n for n in names if n.lower() in FORBIDDEN_DIMENSIONS)
    if forbidden:
        raise CatalogueError(f"{where}: time dimensions are not allowed: {forbidden}.")
    if dict(dimensions).get("freq") != frequency:
        raise CatalogueError(
            f"{where}: dimension freq must match frequency {frequency!r}."
        )
    return EurostatEntry(dataset, frequency, dimensions)


def _parse_ine_entry(where: str, raw: dict[str, object]) -> IneEntry:
    # No other key is accepted: in particular nothing can change the time
    # range of the request, which ine.py fixes (rule R9).
    _check_keys(where, raw, {"source", "code", "operation", "table", "frequency"})
    code = _text(raw["code"], f"{where}: code")
    operation = _text(raw["operation"], f"{where}: operation")
    for name, value in (("code", code), ("operation", operation)):
        if not INE_CODE.match(value):
            raise CatalogueError(
                f"{where}: {name} must contain only capital letters and digits."
            )
    table = raw["table"]
    if not isinstance(table, int) or isinstance(table, bool) or table <= 0:
        raise CatalogueError(f"{where}: table must be a positive integer.")
    frequency = _frequency(raw, where)
    if frequency != "M":
        # Only monthly INE series are read for now (ETDP1826); quarterly
        # periods of the INE have not been checked in real responses.
        raise CatalogueError(f"{where}: only monthly INE series are supported.")
    return IneEntry(code, operation, table, frequency)


def _parse_bde_entry(where: str, raw: dict[str, object]) -> BdeEntry:
    # No other key is accepted: in particular nothing can change the range of
    # the request, which bde.py fixes (rule R9).
    _check_keys(where, raw, {"source", "code", "frequency"})
    code = _text(raw["code"], f"{where}: code")
    if not BDE_CODE.match(code):
        raise CatalogueError(
            f"{where}: code must contain only capital letters, digits, "
            "dots and underscores."
        )
    frequency = _frequency(raw, where)
    if frequency != "M":
        # Only monthly series are read for now: quarterly dates have not been
        # checked in real responses.
        raise CatalogueError(
            f"{where}: only monthly Banco de España series are supported."
        )
    return BdeEntry(code, frequency)


def _text(value: object, where: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CatalogueError(f"{where} must be a non-empty string.")
    return value
