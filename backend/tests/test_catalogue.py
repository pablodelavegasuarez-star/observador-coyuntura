"""The series catalogue file is read and checked."""

import pytest

from observatorio.ingestion.catalogue import (
    CatalogueError,
    load_catalogue,
    parse_catalogue,
)

VALID_ENTRY = """
[[series]]
source = "eurostat"
dataset = "une_rt_m"
frequency = "M"

[series.dimensions]
freq = "M"
s_adj = "SA"
age = "TOTAL"
unit = "PC_ACT"
sex = "T"
geo = "ES"
"""


def test_catalogue_has_the_four_unemployment_series() -> None:
    codes = [entry.source_code for entry in load_catalogue()]
    assert codes == [
        "une_rt_m.M.SA.TOTAL.PC_ACT.T.ES",
        "une_rt_m.M.SA.TOTAL.PC_ACT.M.ES",
        "une_rt_m.M.SA.TOTAL.PC_ACT.F.ES",
        "une_rt_m.M.SA.Y_LT25.PC_ACT.T.ES",
    ]
    assert {entry.frequency for entry in load_catalogue()} == {"M"}


def test_dimensions_keep_the_file_order() -> None:
    entry = parse_catalogue(VALID_ENTRY)[0]
    assert [name for name, _ in entry.dimensions] == [
        "freq", "s_adj", "age", "unit", "sex", "geo",
    ]  # fmt: skip


@pytest.mark.parametrize(
    ("text", "message"),
    [
        ("", "at least one"),
        ("[[series]]\nsource = 1", "exactly the keys"),
        (VALID_ENTRY + VALID_ENTRY, "Duplicate series"),
        (VALID_ENTRY.replace('source = "eurostat"', 'source = "ine"'), "not supported"),
        (VALID_ENTRY.replace('frequency = "M"', 'frequency = "A"'), "frequency must"),
        (VALID_ENTRY.replace('frequency = "M"', 'frequency = "Q"'), "freq must match"),
        (VALID_ENTRY.replace('geo = "ES"', 'geo = "ES"\ntime = "2025-01"'), "time"),
        (VALID_ENTRY.replace('geo = "ES"', 'geo = ""'), "non-empty string"),
        ("not = [valid", "not valid TOML"),
    ],
)
def test_invalid_catalogue_is_rejected(text: str, message: str) -> None:
    with pytest.raises(CatalogueError, match=message):
        parse_catalogue(text)
