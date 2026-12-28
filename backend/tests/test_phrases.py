"""The sentences of the front page are those of the screens specification.

Specification: docs/diseno/especificacion-pantallas.md, 4.3 and 4.4. All the
figures are made up.
"""

from datetime import date
from decimal import Decimal

import pytest
from contract_helpers import DOCS, table

from observatorio.analytics.front_page import ChangeKind
from observatorio.analytics.series import Frequency
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.phrases import HEADLINES, headline, rarity_phrase

SCREENS = (DOCS / "diseno" / "especificacion-pantallas.md").read_text(encoding="utf-8")
MAIN = [d for d in DEFINITIONS if d.breakdown_of is None]
BY_ID = {d.id: d for d in DEFINITIONS}
ROWS = {row[0]: row[1:] for row in table(SCREENS, "Indicador")}
UNITS = dict(table(SCREENS, "Sin variación"))
OCTOBER, QUARTER_3 = date(2026, 10, 1), date(2026, 7, 1)
# How the column "Sube" goes on after the part that "…" stands for.
RISING = ("sube", "crece", "mejora", "más que")


def period_of(definition: Definition) -> tuple[date, str]:
    if definition.frequency is Frequency.MONTHLY:
        return OCTOBER, "octubre de 2026"
    return QUARTER_3, "tercer trimestre de 2026"


def write(indicator: str, level: str, change: str | None) -> str:
    definition = next(d for d in MAIN if d.id == indicator)
    return headline(
        definition,
        Decimal(level),
        None if change is None else Decimal(change),
        period_of(definition)[0],
    )


def whole(cell: str, rising: str) -> str:
    """A cell of the table without its "…", which repeats the first column."""
    if cell.startswith("…"):
        start = min(rising.index(verb) for verb in RISING if verb in rising)
        return rising[:start] + cell[1:]
    if cell.endswith("…"):
        words = cell[:-1].split()
        # "Empeoran las…": goes on after the "las" of "Mejoran las …".
        return " ".join(words) + rising.partition(f" {words[-1]}")[2]
    return cell


def test_every_indicator_of_the_dashboard_has_a_headline() -> None:
    assert list(HEADLINES) == [d.id for d in MAIN]
    assert list(ROWS) == list(UNITS) == [d.texts.name for d in MAIN]


@pytest.mark.parametrize("definition", MAIN, ids=lambda d: d.id)
def test_headlines_match_the_specification(definition: Definition) -> None:
    kind, up, down, same = ROWS[definition.texts.name]
    period, period_name = period_of(definition)
    digits = definition.change_decimals

    assert (
        HEADLINES[definition.id].change
        is ({"corta": ChangeKind.SHORT, "anual": ChangeKind.YEARLY}[kind])
    )
    for change, cell in (("1.3", up), ("-1.3", down), ("0", same)):
        level = Decimal("12.3")
        level_text = {0: "12", 1: "12,3", 2: "12,30"}[definition.level_decimals]
        expected = (
            whole(cell, up)
            .replace("{X}", "1,30" if digits == 2 else "1,3")
            .replace("{N}", level_text)
            .replace("{P}", period_name)
        )
        assert headline(definition, level, Decimal(change), period) == expected


@pytest.mark.parametrize("definition", MAIN, ids=lambda d: d.id)
def test_headlines_without_a_change_match_the_specification(
    definition: Definition,
) -> None:
    period, period_name = period_of(definition)
    level_text = {0: "12", 1: "12,3", 2: "12,30"}[definition.level_decimals]
    unit = UNITS[definition.texts.name].replace("{N}", level_text)

    assert "«{Nombre}: {N}, {P}»" in SCREENS
    assert headline(definition, Decimal("12.3"), None, period) == (
        f"{definition.texts.name}: {unit}, {period_name}"
    )


@pytest.mark.parametrize(
    ("change", "text"),
    [
        ("0.05", "La inflación sube al 2,0 % en octubre de 2026"),
        ("0.04", "La inflación se mantiene en el 2,0 % en octubre de 2026"),
        ("-0.04", "La inflación se mantiene en el 2,0 % en octubre de 2026"),
        ("-0.05", "La inflación baja al 2,0 % en octubre de 2026"),
    ],
)
def test_the_rounded_change_decides_the_verb(change: str, text: str) -> None:
    assert write("inflation", "2", change) == text


@pytest.mark.parametrize("change", ["0.3", "-0.3", "0", None])
def test_negative_or_zero_levels_need_no_change(change: str | None) -> None:
    for quoted in (
        "cae un {N} % anual",
        "Los precios bajan un {N} % anual en {P}",
        "Los precios no varían en un año, en {P}",
    ):
        assert f"«{quoted}»" in SCREENS
    october = "octubre de 2026"

    assert write("household-financing-growth", "-1.2", change) == (
        "La financiación a los hogares cae un 1,2 % anual"
    )
    assert write("inflation", "-0.3", change) == (
        f"Los precios bajan un 0,3 % anual en {october}"
    )
    for level in ("0", "0.04", "-0.04"):
        assert write("inflation", level, change) == (
            f"Los precios no varían en un año, en {october}"
        )


def test_financing_at_zero_is_not_negative() -> None:
    assert write("household-financing-growth", "-0.04", "0.3") == (
        "La financiación a los hogares crece más que el mes anterior: 0,0 % anual"
    )


def test_figures_are_written_in_spanish() -> None:
    period = "tercer trimestre de 2026"
    assert write("gdp", "359294", None) == f"PIB: 359.294 millones de euros, {period}"
    assert write("gdp", "1359294", None).startswith("PIB: 1.359.294 ")
    # Four figures go together, as the browser writes them.
    assert ": 9872 viviendas," in write("home-sales", "9872", None)
    assert ": −1,1 puntos," in write("consumer-confidence", "-1.1", None)


# --- 4.3 ---


def rarity(change: str, percentile: str, monthly: bool = True) -> str:
    return rarity_phrase(
        BY_ID["inflation" if monthly else "gdp"],
        Decimal(change),
        Decimal(percentile),
        2008,
    )


def expected(row: int, percentile: str, periods: str = "meses") -> str:
    """The sentence of one row of the table 4.3."""
    return (
        table(SCREENS, "Variación")[row][2]
        .replace("{p}", percentile)
        .replace("{meses/trimestres}", periods)
        .replace("{año}", "2008")
    )


@pytest.mark.parametrize(
    ("change", "percentile", "row", "shown"),
    [
        ("0.3", "93.478", 0, "93,5"),
        ("0.3", "50", 0, "50,0"),
        ("-0.8", "4.9689", 1, "5,0"),
        ("-0.8", "49.99", 1, "50,0"),
        ("0.3", "49.99", 2, "50,0"),
        ("-0.3", "50", 2, "50,0"),
        ("0", "57.1", 2, "57,1"),
        ("0", "40", 2, "40,0"),
        # Shown as 0,0: neither a rise nor a fall.
        ("0.04", "80", 2, "80,0"),
        ("-0.04", "20", 2, "20,0"),
        # The extremes.
        ("0.3", "100", 3, ""),
        ("-0.3", "0", 4, ""),
        ("-0.3", "100", 5, ""),
        ("0", "100", 5, ""),
        ("0.3", "0", 6, ""),
        ("0", "0", 6, ""),
        # Not exactly an extreme, even if it is shown like one.
        ("0.3", "99.96", 0, "100,0"),
        ("-0.3", "0.04", 1, "0,0"),
    ],
)
def test_rarity_phrase_matches_the_specification(
    change: str, percentile: str, row: int, shown: str
) -> None:
    assert rarity(change, percentile) == expected(row, shown)
    assert rarity(change, percentile, monthly=False) == expected(
        row, shown, "trimestres"
    )


def test_rarity_table_has_the_expected_rows() -> None:
    assert [row[:2] for row in table(SCREENS, "Variación")] == [
        ["Positiva", "50 o más"],
        ["Negativa", "Menos de 50"],
        ["Cualquier otro caso", ""],
        ["Positiva", "Exactamente 100"],
        ["Negativa", "Exactamente 0"],
        ["Cualquier otro caso", "Exactamente 100"],
        ["Cualquier otro caso", "Exactamente 0"],
    ]
