"""The series catalogue file is read and checked."""

import pytest

from observatorio.ingestion.catalogue import (
    BdeEntry,
    CatalogueError,
    EurostatEntry,
    IneEntry,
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

VALID_INE_ENTRY = """
[[series]]
source = "ine"
code = "ETDP1826"
operation = "ETDP"
table = 6150
frequency = "M"
"""


VALID_BDE_ENTRY = """
[[series]]
source = "bde"
code = "D_G2B1I0ZP"
frequency = "M"
"""


def test_catalogue_has_the_twenty_eurostat_series() -> None:
    # Codes and dimensions: docs/datos/especificacion-cuadro.md, sections 3-5.
    frequencies = {
        entry.source_code: entry.frequency
        for entry in load_catalogue()
        if isinstance(entry, EurostatEntry)
    }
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
    assert len(frequencies) == 20


def test_dimensions_keep_the_file_order() -> None:
    entry = parse_catalogue(VALID_ENTRY)[0]
    assert isinstance(entry, EurostatEntry)
    assert [name for name, _ in entry.dimensions] == [
        "freq", "s_adj", "age", "unit", "sex", "geo",
    ]  # fmt: skip


@pytest.mark.parametrize(
    ("text", "message"),
    [
        ("", "at least one"),
        ("[[series]]\nsource = 1", "exactly the keys"),
        (VALID_ENTRY + VALID_ENTRY, "Duplicate series"),
        (VALID_ENTRY.replace('source = "eurostat"', 'source = "ecb"'), "not supported"),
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


def test_catalogue_has_the_ine_home_sales_series() -> None:
    # Spec §3 #29: INE, ETDP, table 6150, series ETDP1826 (monthly).
    ine = [entry for entry in load_catalogue() if isinstance(entry, IneEntry)]
    assert ine == [IneEntry("ETDP1826", "ETDP", 6150, "M")]
    assert ine[0].source_code == "ETDP1826"
    assert len(load_catalogue()) == 24


@pytest.mark.parametrize(
    ("text", "message"),
    [
        # No key can set the time range of the request (rule R9).
        (VALID_INE_ENTRY + 'date = "19000101:"', "exactly the keys"),
        (VALID_INE_ENTRY + "nult = 600", "exactly the keys"),
        (VALID_INE_ENTRY.replace("table = 6150\n", ""), "exactly the keys"),
        (VALID_INE_ENTRY.replace('"ETDP1826"', '"ETDP1826?nult=5"'), "capital"),
        (VALID_INE_ENTRY.replace('"ETDP1826"', '"etdp1826"'), "capital"),
        (
            VALID_INE_ENTRY.replace('operation = "ETDP"', 'operation = "ETDP/1"'),
            "capital",
        ),
        (VALID_INE_ENTRY.replace("6150", '"6150"'), "positive integer"),
        (VALID_INE_ENTRY.replace("6150", "0"), "positive integer"),
        (VALID_INE_ENTRY.replace('frequency = "M"', 'frequency = "Q"'), "only monthly"),
        (
            VALID_INE_ENTRY.replace('frequency = "M"', 'frequency = "A"'),
            "frequency must",
        ),
        (VALID_INE_ENTRY + VALID_INE_ENTRY, "Duplicate series"),
    ],
)
def test_invalid_ine_entry_is_rejected(text: str, message: str) -> None:
    with pytest.raises(CatalogueError, match=message):
        parse_catalogue(text)


def test_catalogue_has_the_three_banco_de_espana_series() -> None:
    # Spec §3 #19, #20 and #22. The API code is stored, not the BE_ alias.
    bde = [entry for entry in load_catalogue() if isinstance(entry, BdeEntry)]
    assert bde == [
        BdeEntry("D_G2B1I0ZP", "M"),
        BdeEntry("DCF_M.N.ES.W0.S1M.S1.N.L.LE.FD.T._Z.XDC._T.M.V.TVA._T", "M"),
        BdeEntry("D_BEEA2020", "M"),
    ]
    assert [entry.source_code for entry in bde] == [entry.code for entry in bde]


@pytest.mark.parametrize(
    ("text", "message"),
    [
        # No key can set the time range of the request (rule R9).
        (VALID_BDE_ENTRY + 'rango = "30M"', "exactly the keys"),
        (VALID_BDE_ENTRY.replace('frequency = "M"', ""), "exactly the keys"),
        (VALID_BDE_ENTRY.replace("I0ZP", "I0ZP&rango=30M"), "code must contain"),
        (VALID_BDE_ENTRY.replace("I0ZP", "I0ZP,D_BEEA2020"), "code must contain"),
        (VALID_BDE_ENTRY.replace("D_G2B1I0ZP", "d_g2b1i0zp"), "code must contain"),
        (VALID_BDE_ENTRY.replace('frequency = "M"', 'frequency = "Q"'), "only monthly"),
        (VALID_BDE_ENTRY + VALID_BDE_ENTRY, "Duplicate series"),
    ],
)
def test_invalid_bde_entry_is_rejected(text: str, message: str) -> None:
    with pytest.raises(CatalogueError, match=message):
        parse_catalogue(text)
