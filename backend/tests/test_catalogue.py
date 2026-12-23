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


def test_catalogue_has_the_twenty_eurostat_series() -> None:
    # Codes and dimensions: docs/datos/especificacion-cuadro.md, sections 3-5.
    frequencies = {entry.source_code: entry.frequency for entry in load_catalogue()}
    assert frequencies == {
        "une_rt_m.M.SA.TOTAL.PC_ACT.T.ES": "M",
        "une_rt_m.M.SA.TOTAL.PC_ACT.M.ES": "M",
        "une_rt_m.M.SA.TOTAL.PC_ACT.F.ES": "M",
        "une_rt_m.M.SA.Y_LT25.PC_ACT.T.ES": "M",
        "namq_10_gdp.Q.CLV20_MEUR.SCA.B1GQ.ES": "Q",
        "namq_10_gdp.Q.CLV_PCH_PRE.SCA.B1GQ.ES": "Q",
        "namq_10_gdp.Q.CLV_PCH_SM.SCA.B1GQ.ES": "Q",
        "sts_inpr_m.M.PRD.B-D.SCA.I21.ES": "M",
        "sts_inpr_m.M.PRD.B-D.SCA.PCH_PRE.ES": "M",
        "sts_inpr_m.M.PRD.MIG_CAG.SCA.I21.ES": "M",
        "sts_inpr_m.M.PRD.MIG_CAG.SCA.PCH_PRE.ES": "M",
        "namq_10_fcs.Q.CLV20_MEUR.SCA.P31_S14.ES": "Q",
        "namq_10_fcs.Q.CLV_PCH_PRE.SCA.P31_S14.ES": "Q",
        "namq_10_fcs.Q.CLV_PCH_SM.SCA.P31_S14.ES": "Q",
        "ei_bssi_m_r2.M.BS-CSMCI-BAL.SA.ES": "M",
        "ei_bsin_q_r2.Q.BS-ICU-PC.SA.ES": "Q",
        "ei_bsbu_m_r2.M.BS-CEME-BAL.SA.ES": "M",
        "nasq_10_f_bs.Q.PC_GDP.S14_S15.LIAB.F4.ES": "Q",
        "nasq_10_ki.Q.PC.SCA.SRG_S14_S15.S14_S15.ES": "Q",
        "prc_hicp_minr.M.RCH_A.TOTAL.ES": "M",
    }
    assert len(load_catalogue()) == 20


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
