"""Series catalogue: the TOML file that lists what the ingestion downloads."""

import tomllib
from dataclasses import dataclass
from importlib import resources

SUPPORTED_SOURCES = frozenset({"eurostat"})
FREQUENCIES = frozenset({"M", "Q"})
# A time dimension or filter would let a response cover only part of the
# history; with rule R9 the missing periods would then be deleted.
FORBIDDEN_DIMENSIONS = frozenset({"time", "time_period"})


class CatalogueError(ValueError):
    """The catalogue file is not valid."""


@dataclass(frozen=True)
class CatalogueEntry:
    """One series to download, as its source identifies it."""

    source: str
    dataset: str
    frequency: str
    # (dimension, value) pairs in the dataset's own order.
    dimensions: tuple[tuple[str, str], ...]

    @property
    def source_code(self) -> str:
        """Code stored in series.source_code, e.g. une_rt_m.M.SA.TOTAL.PC_ACT.T.ES."""
        return ".".join([self.dataset, *(value for _, value in self.dimensions)])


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
    expected_keys = {"source", "dataset", "frequency", "dimensions"}
    if set(raw) != expected_keys:
        raise CatalogueError(
            f"{where} must have exactly the keys {sorted(expected_keys)}; "
            f"found {sorted(raw)}."
        )

    source = _text(raw["source"], f"{where}: source")
    dataset = _text(raw["dataset"], f"{where}: dataset")
    frequency = _text(raw["frequency"], f"{where}: frequency")
    if source not in SUPPORTED_SOURCES:
        raise CatalogueError(f"{where}: source {source!r} is not supported yet.")
    if frequency not in FREQUENCIES:
        raise CatalogueError(
            f"{where}: frequency must be one of {sorted(FREQUENCIES)}."
        )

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
    return CatalogueEntry(source, dataset, frequency, dimensions)


def _text(value: object, where: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CatalogueError(f"{where} must be a non-empty string.")
    return value
