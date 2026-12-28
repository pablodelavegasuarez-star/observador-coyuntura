"""The 18 indicators: what the API needs to know to answer for each one.

Same content and order as the tables of docs/api/contrato-indicadores.md. The
tests compare them with the contract and with the ingestion catalogue.
"""

from dataclasses import dataclass
from typing import Final, Literal

from observatorio.analytics.changes import ChangeUnit
from observatorio.analytics.series import Frequency
from observatorio.api.indicator_models import (
    Adjustment,
    Block,
    ChangeUnitText,
    IndicatorId,
)

SourceName = Literal["Eurostat", "INE", "Banco de España"]

SCA: Final = "Desestacionalizada y corregida de calendario"
SA: Final = "Desestacionalizada"
NSA: Final = "Sin ajustar"

PERCENT: Final = "%"
PERCENTAGE_POINTS: Final = "p. p."
POINTS: Final = "puntos"

VOLUME = "Millones de euros, volúmenes encadenados (referencia 2020)"
INDEX = "Índice, 2021 = 100"
LABOUR_FORCE = "% de la población activa"
BALANCE = "Saldo de respuestas"
ANNUAL_RATE = "% (tasa interanual)"


@dataclass(frozen=True)
class Source:
    """Who publishes the data: its code in the database and its public name."""

    code: str
    name: SourceName


EUROSTAT = Source("eurostat", "Eurostat")
INE = Source("ine", "INE")
BDE = Source("bde", "Banco de España")


@dataclass(frozen=True)
class Published:
    """A change taken from another series of the same source (rule R8)."""

    series_code: str


@dataclass(frozen=True)
class Calculated:
    """A change we calculate from the level (rule R8)."""


CALCULATED = Calculated()

# None: the indicator does not have that change (rule R2, section 5 and N1).
ChangeOrigin = Published | Calculated | None


@dataclass(frozen=True)
class Definition:
    """One indicator, with the public texts of the contract."""

    id: IndicatorId
    name: str
    block: Block
    frequency: Frequency
    source: Source
    series_code: str
    url: str
    unit: str
    adjustment: Adjustment
    # Against the month before, or the quarter before.
    short_change: ChangeOrigin
    yearly_change: ChangeOrigin
    change_unit: ChangeUnitText
    level_decimals: int = 1
    change_decimals: int = 1
    breakdown_of: Literal["unemployment-rate"] | None = None

    @property
    def calculation_unit(self) -> ChangeUnit:
        """How a change is calculated (rule R4)."""
        is_percent = self.change_unit == PERCENT
        return ChangeUnit.PERCENT if is_percent else ChangeUnit.POINTS

    @property
    def series_codes(self) -> tuple[str, ...]:
        """Every stored series the indicator needs, the level first."""
        changes = (self.short_change, self.yearly_change)
        published = [c.series_code for c in changes if isinstance(c, Published)]
        return (self.series_code, *published)


def _eurostat_url(dataset: str) -> str:
    return (
        "https://ec.europa.eu/eurostat/databrowser/view/"
        f"{dataset}/default/table?lang=en"
    )


def _bde_url(table: str) -> str:
    return f"https://www.bde.es/webbe/es/estadisticas/compartido/datos/pdf/{table}.pdf"


DEFINITIONS: Final = (
    Definition(
        id="gdp",
        name="PIB",
        block="Actividad",
        frequency=Frequency.QUARTERLY,
        source=EUROSTAT,
        series_code="namq_10_gdp.Q.CLV20_MEUR.SCA.B1GQ.ES",
        url=_eurostat_url("namq_10_gdp"),
        unit=VOLUME,
        adjustment=SCA,
        short_change=Published("namq_10_gdp.Q.CLV_PCH_PRE.SCA.B1GQ.ES"),
        yearly_change=Published("namq_10_gdp.Q.CLV_PCH_SM.SCA.B1GQ.ES"),
        change_unit=PERCENT,
        level_decimals=0,
    ),
    Definition(
        id="industrial-production",
        name="Producción industrial",
        block="Actividad",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="sts_inpr_m.M.PRD.B-D.SCA.I21.ES",
        url=_eurostat_url("sts_inpr_m"),
        unit=INDEX,
        adjustment=SCA,
        short_change=Published("sts_inpr_m.M.PRD.B-D.SCA.PCH_PRE.ES"),
        # Eurostat publishes it, but not with this adjustment (N4).
        yearly_change=CALCULATED,
        change_unit=PERCENT,
    ),
    Definition(
        id="capital-goods-production",
        name="Producción de bienes de equipo",
        block="Actividad",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="sts_inpr_m.M.PRD.MIG_CAG.SCA.I21.ES",
        url=_eurostat_url("sts_inpr_m"),
        unit=INDEX,
        adjustment=SCA,
        short_change=Published("sts_inpr_m.M.PRD.MIG_CAG.SCA.PCH_PRE.ES"),
        yearly_change=CALCULATED,
        change_unit=PERCENT,
    ),
    Definition(
        id="household-consumption",
        name="Consumo de los hogares",
        block="Actividad",
        frequency=Frequency.QUARTERLY,
        source=EUROSTAT,
        series_code="namq_10_fcs.Q.CLV20_MEUR.SCA.P31_S14.ES",
        url=_eurostat_url("namq_10_fcs"),
        unit=VOLUME,
        adjustment=SCA,
        short_change=Published("namq_10_fcs.Q.CLV_PCH_PRE.SCA.P31_S14.ES"),
        yearly_change=Published("namq_10_fcs.Q.CLV_PCH_SM.SCA.P31_S14.ES"),
        change_unit=PERCENT,
        level_decimals=0,
    ),
    Definition(
        id="unemployment-rate",
        name="Tasa de paro",
        block="Empleo",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="une_rt_m.M.SA.TOTAL.PC_ACT.T.ES",
        url=_eurostat_url("une_rt_m"),
        unit=LABOUR_FORCE,
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="construction-employment-expectations",
        name="Expectativas de empleo en la construcción",
        block="Empleo",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="ei_bsbu_m_r2.M.BS-CEME-BAL.SA.ES",
        url=_eurostat_url("ei_bsbu_m_r2"),
        unit=BALANCE,
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=POINTS,
    ),
    Definition(
        id="consumer-confidence",
        name="Confianza del consumidor",
        block="Confianza",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="ei_bssi_m_r2.M.BS-CSMCI-BAL.SA.ES",
        url=_eurostat_url("ei_bssi_m_r2"),
        unit=BALANCE,
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=POINTS,
    ),
    Definition(
        id="capacity-utilisation",
        name="Utilización de la capacidad productiva",
        block="Confianza",
        frequency=Frequency.QUARTERLY,
        source=EUROSTAT,
        series_code="ei_bsin_q_r2.Q.BS-ICU-PC.SA.ES",
        url=_eurostat_url("ei_bsin_q_r2"),
        unit="% de la capacidad",
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="household-debt",
        name="Deuda de los hogares",
        block="Hogares y crédito",
        frequency=Frequency.QUARTERLY,
        source=EUROSTAT,
        series_code="nasq_10_f_bs.Q.PC_GDP.S14_S15.LIAB.F4.ES",
        url=_eurostat_url("nasq_10_f_bs"),
        unit="% del PIB",
        adjustment=NSA,
        short_change=None,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="household-financing-growth",
        name="Crecimiento de la financiación a los hogares",
        block="Hogares y crédito",
        frequency=Frequency.MONTHLY,
        source=BDE,
        series_code="DCF_M.N.ES.W0.S1M.S1.N.L.LE.FD.T._Z.XDC._T.M.V.TVA._T",
        url=_bde_url("a0321"),
        unit=ANNUAL_RATE,
        adjustment=NSA,
        # The level is already a yearly rate (N1).
        short_change=CALCULATED,
        yearly_change=None,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="household-saving-rate",
        name="Tasa de ahorro de los hogares",
        block="Hogares y crédito",
        frequency=Frequency.QUARTERLY,
        source=EUROSTAT,
        series_code="nasq_10_ki.Q.PC.SCA.SRG_S14_S15.S14_S15.ES",
        url=_eurostat_url("nasq_10_ki"),
        unit="% de la renta disponible bruta",
        adjustment=SCA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="doubtful-loans-ratio",
        name="Ratio de créditos dudosos",
        block="Hogares y crédito",
        frequency=Frequency.MONTHLY,
        source=BDE,
        series_code="D_BEEA2020",
        url=_bde_url("a0403"),
        unit="%",
        adjustment=NSA,
        short_change=None,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="home-sales",
        name="Compraventa de viviendas",
        block="Vivienda",
        frequency=Frequency.MONTHLY,
        source=INE,
        series_code="ETDP1826",
        url="https://www.ine.es/jaxiT3/Tabla.htm?t=6150",
        unit="Número de viviendas",
        adjustment=NSA,
        short_change=None,
        yearly_change=CALCULATED,
        change_unit=PERCENT,
        level_decimals=0,
    ),
    Definition(
        id="ten-year-bond-yield",
        name="Bono a 10 años",
        block="Mercados y precios",
        frequency=Frequency.MONTHLY,
        source=BDE,
        series_code="D_G2B1I0ZP",
        url=_bde_url("a0210"),
        unit="%",
        adjustment=NSA,
        short_change=None,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
        level_decimals=2,
        change_decimals=2,
    ),
    Definition(
        id="inflation",
        name="Inflación (IPCA)",
        block="Mercados y precios",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="prc_hicp_minr.M.RCH_A.TOTAL.ES",
        url=_eurostat_url("prc_hicp_minr"),
        unit=ANNUAL_RATE,
        adjustment=NSA,
        # The level is already a yearly rate (section 5).
        short_change=CALCULATED,
        yearly_change=None,
        change_unit=PERCENTAGE_POINTS,
    ),
    Definition(
        id="unemployment-rate-men",
        name="Tasa de paro de hombres",
        block="Empleo",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="une_rt_m.M.SA.TOTAL.PC_ACT.M.ES",
        url=_eurostat_url("une_rt_m"),
        unit=LABOUR_FORCE,
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
        breakdown_of="unemployment-rate",
    ),
    Definition(
        id="unemployment-rate-women",
        name="Tasa de paro de mujeres",
        block="Empleo",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="une_rt_m.M.SA.TOTAL.PC_ACT.F.ES",
        url=_eurostat_url("une_rt_m"),
        unit=LABOUR_FORCE,
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
        breakdown_of="unemployment-rate",
    ),
    Definition(
        id="unemployment-rate-under-25",
        name="Tasa de paro de menores de 25 años",
        block="Empleo",
        frequency=Frequency.MONTHLY,
        source=EUROSTAT,
        series_code="une_rt_m.M.SA.Y_LT25.PC_ACT.T.ES",
        url=_eurostat_url("une_rt_m"),
        unit=LABOUR_FORCE,
        adjustment=SA,
        short_change=CALCULATED,
        yearly_change=CALCULATED,
        change_unit=PERCENTAGE_POINTS,
        breakdown_of="unemployment-rate",
    ),
)
