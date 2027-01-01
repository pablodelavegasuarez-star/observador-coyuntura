"""The sentences that the API writes, in Spanish and ready to show (P12).

The only place for them. Those of the front page are the headlines (4.4),
rarity phrases (4.3) and questions (4.7) of docs/diseno/especificacion-pantallas.md;
the tests compare them. They are fixed sentences with gaps: {X} is the change
without its sign, {N} the level and {P} the period. Which indicator is shown is
decided by analytics/front_page.py. Those of GET /situation, at the end, are in
section 13 of docs/datos/especificacion-cuadro.md.
"""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Final

from observatorio.analytics.front_page import ChangeKind
from observatorio.analytics.questions import Answer
from observatorio.analytics.rounding import round_half_away
from observatorio.analytics.series import Frequency
from observatorio.analytics.situation import Counts
from observatorio.api.definitions import Definition
from observatorio.api.indicator_models import IndicatorId

PERCENTILE_DECIMALS: Final = 1

_MONTHS: Final = (
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
)
_QUARTERS: Final = ("primer", "segundo", "tercer", "cuarto")


@dataclass(frozen=True)
class Headline:
    """The headlines of one indicator."""

    # The change it talks about.
    change: ChangeKind
    up: str
    down: str
    same: str
    # The level with its unit, for the headline without a change.
    level: str
    # Instead of all the others, if the level is below zero or is zero.
    negative: str | None = None
    zero: str | None = None


HEADLINES: Final[Mapping[IndicatorId, Headline]] = {
    "gdp": Headline(
        ChangeKind.SHORT,
        up="El PIB crece un {X} % en el {P}",
        down="El PIB cae un {X} % en el {P}",
        same="El PIB no varía en el {P}",
        level="{N} millones de euros",
    ),
    "industrial-production": Headline(
        ChangeKind.SHORT,
        up="La producción industrial sube un {X} % en {P}",
        down="La producción industrial baja un {X} % en {P}",
        same="La producción industrial no varía en {P}",
        level="índice {N} (2021 = 100)",
    ),
    "capital-goods-production": Headline(
        ChangeKind.SHORT,
        up="La producción de bienes de equipo sube un {X} % en {P}",
        down="La producción de bienes de equipo baja un {X} % en {P}",
        same="La producción de bienes de equipo no varía en {P}",
        level="índice {N} (2021 = 100)",
    ),
    "household-consumption": Headline(
        ChangeKind.SHORT,
        up="El consumo de los hogares crece un {X} % en el {P}",
        down="El consumo de los hogares cae un {X} % en el {P}",
        same="El consumo de los hogares no varía en el {P}",
        level="{N} millones de euros",
    ),
    "unemployment-rate": Headline(
        ChangeKind.SHORT,
        up="El paro sube al {N} % en {P}",
        down="El paro baja al {N} % en {P}",
        same="El paro se mantiene en el {N} % en {P}",
        level="{N} %",
    ),
    "construction-employment-expectations": Headline(
        ChangeKind.SHORT,
        up="Mejoran las expectativas de empleo en la construcción en {P}",
        down="Empeoran las expectativas de empleo en la construcción en {P}",
        same="No cambian las expectativas de empleo en la construcción en {P}",
        level="{N} puntos",
    ),
    "consumer-confidence": Headline(
        ChangeKind.SHORT,
        up="La confianza del consumidor mejora en {P}",
        down="La confianza del consumidor empeora en {P}",
        same="La confianza del consumidor no cambia en {P}",
        level="{N} puntos",
    ),
    "capacity-utilisation": Headline(
        ChangeKind.SHORT,
        up="La industria usa el {N} % de su capacidad, más que el trimestre anterior",
        down="La industria usa el {N} % de su capacidad, "
        "menos que el trimestre anterior",
        same="La industria usa el {N} % de su capacidad, "
        "igual que el trimestre anterior",
        level="{N} %",
    ),
    "household-debt": Headline(
        ChangeKind.YEARLY,
        up="La deuda de los hogares sube en un año, hasta el {N} % del PIB",
        down="La deuda de los hogares baja en un año, hasta el {N} % del PIB",
        same="La deuda de los hogares se mantiene en el {N} % del PIB",
        level="{N} % del PIB",
    ),
    "household-financing-growth": Headline(
        ChangeKind.SHORT,
        up="La financiación a los hogares crece más que el mes anterior: {N} % anual",
        down="La financiación a los hogares crece menos que el mes anterior: "
        "{N} % anual",
        same="La financiación a los hogares crece igual que el mes anterior: "
        "{N} % anual",
        level="{N} % anual",
        negative="La financiación a los hogares cae un {N} % anual",
    ),
    "household-saving-rate": Headline(
        ChangeKind.SHORT,
        up="El ahorro de los hogares sube al {N} % de su renta",
        down="El ahorro de los hogares baja al {N} % de su renta",
        same="El ahorro de los hogares se mantiene en el {N} % de su renta",
        level="{N} % de la renta",
    ),
    "doubtful-loans-ratio": Headline(
        ChangeKind.YEARLY,
        up="Los créditos dudosos suben en un año, hasta el {N} %",
        down="Los créditos dudosos bajan en un año, hasta el {N} %",
        same="Los créditos dudosos se mantienen en el {N} %",
        level="{N} %",
    ),
    "home-sales": Headline(
        ChangeKind.YEARLY,
        up="Las ventas de viviendas suben un {X} % en un año",
        down="Las ventas de viviendas caen un {X} % en un año",
        same="Las ventas de viviendas no varían en un año",
        level="{N} ventas",
    ),
    "ten-year-bond-yield": Headline(
        ChangeKind.YEARLY,
        up="El interés del bono a 10 años sube en un año, hasta el {N} %",
        down="El interés del bono a 10 años baja en un año, hasta el {N} %",
        same="El interés del bono a 10 años se mantiene en el {N} %",
        level="{N} %",
    ),
    "inflation": Headline(
        ChangeKind.SHORT,
        up="La inflación sube al {N} % en {P}",
        down="La inflación baja al {N} % en {P}",
        same="La inflación se mantiene en el {N} % en {P}",
        level="{N} % anual",
        negative="Los precios bajan un {N} % anual en {P}",
        zero="Los precios no varían en un año, en {P}",
    ),
}


def headline(
    definition: Definition, level: Decimal, change: Decimal | None, period: date
) -> str:
    """The headline of the last period; exact figures, rounded here.

    What is shown decides the sentence: a change shown as 0,0 is "no change".
    """
    texts = HEADLINES[definition.id]
    shown = round_half_away(level, definition.level_decimals)
    gaps = {
        "N": _figure(shown),
        "P": _period(period, definition.frequency),
    }
    if texts.negative is not None and shown < 0:
        return texts.negative.format_map(gaps | {"N": _figure(abs(shown))})
    if texts.zero is not None and shown == 0:
        return texts.zero.format_map(gaps)
    if change is None:
        return f"{definition.texts.name}: {texts.level}, {{P}}".format_map(gaps)
    moved = round_half_away(change, definition.change_decimals)
    gaps["X"] = _figure(abs(moved))
    sentence = texts.up if moved > 0 else texts.down if moved < 0 else texts.same
    return sentence.format_map(gaps)


def rarity_phrase(
    definition: Definition, change: Decimal, percentile: Decimal, first_year: int
) -> str:
    """How unusual a change is, in words; exact figures, rounded here.

    The sign is that of the change as it is shown. The percentile is compared
    without rounding: only an exact 0 or 100 means that no period goes beyond.
    """
    shown = round_half_away(change, definition.change_decimals)
    since = f"desde {first_year}"
    if percentile == 100:
        what = "subida" if shown > 0 else "variación"
        return f"Ninguna {what} mayor {since}"
    if percentile == 0:
        what = "bajada mayor" if shown < 0 else "variación menor"
        return f"Ninguna {what} {since}"
    is_monthly = definition.frequency is Frequency.MONTHLY
    share = _figure(round_half_away(percentile, PERCENTILE_DECIMALS))
    periods = f"{share} % de los {'meses' if is_monthly else 'trimestres'}"
    if shown > 0 and percentile >= 50:
        return f"Subió más que en el {periods} {since}"
    if shown < 0 and percentile < 50:
        return f"Desde {first_year}, solo en el {periods} bajó más"
    return f"La variación fue mayor que en el {periods} {since}"


# The questions, in the order of the front page (4.7). They do not judge.
QUESTIONS: Final[Mapping[IndicatorId, str]] = {
    "gdp": "¿Crece la economía?",
    "unemployment-rate": "¿Hay más paro?",
    "inflation": "¿Hay más inflación?",
    "home-sales": "¿Se venden más casas?",
    "household-debt": "¿Pesa más la deuda de las familias?",
    "consumer-confidence": "¿Están más animadas las familias?",
}
ANSWERS: Final[Mapping[Answer, str]] = {
    Answer.YES: "Sí",
    Answer.NO: "No",
    Answer.NO_CHANGE: "No, sigue igual",
    Answer.SAME: "Igual",
    Answer.ALMOST_SAME: "Casi igual",
    Answer.NO_DATA: "Sin dato",
}


def _figure(value: Decimal) -> str:
    """-1234.5 is "−1234,5" and 12345 is "12.345", as the browser writes them."""
    # Spanish does not separate the thousands of a number of four figures.
    text = f"{value:,}" if abs(value) >= 10_000 else f"{value}"
    return text.translate({ord(","): ".", ord("."): ",", ord("-"): "−"})


def _period(period: date, frequency: Frequency) -> str:
    """Always with its year: "octubre de 2026" or "tercer trimestre de 2026"."""
    if frequency is Frequency.MONTHLY:
        return f"{_MONTHS[period.month - 1]} de {period.year}"
    return f"{_QUARTERS[(period.month - 1) // 3]} trimestre de {period.year}"


# --- GET /situation ---

# Of the grades 1 to 6, in order.
GRADE_TEXTS: Final = ("Muy mal", "Mal", "Algo mal", "Algo bien", "Bien", "Muy bien")

# Fixed: they do not change if the source revises the data.
CRISIS_HEADLINES: Final[Mapping[str, str]] = {
    "2008": "Antes de la crisis de 2008, casi todo iba ya a peor",
    "2012": "Antes de la crisis de 2012, la economía seguía tocada",
    "2020": "Antes de la crisis de 2020, no había una señal clara",
}


def situation_headline(counts: Counts) -> str | None:
    """How many are good and where they go; None if either is not known."""
    if not counts.with_position or not counts.with_trend:
        return None
    level = _sign(counts.good - counts.bad)
    direction = _sign(counts.better - counts.worse)
    first = {1: "Más de la mitad", 0: "La mitad", -1: "Menos de la mitad"}[level]
    second = {
        1: "son más los que mejoran",
        0: "mejoran tantos como empeoran",
        -1: "son más los que empeoran",
    }[direction]
    link = "pero" if level * direction < 0 else "y"
    return f"{first} está bien, {link} {second}"


@dataclass(frozen=True)
class _Tense:
    """The verbs of a summary: each one for one indicator and for several."""

    are: tuple[str, str]
    have_gone: tuple[str, str]
    stay: tuple[str, str]
    in_a_year: str


_NOW: Final = _Tense(
    are=("está", "están"),
    have_gone=("ha ido", "han ido"),
    stay=("sigue", "siguen"),
    in_a_year="En el último año",
)
_THEN: Final = _Tense(
    are=("estaba", "estaban"),
    have_gone=("había ido", "habían ido"),
    stay=("seguía", "seguían"),
    in_a_year="En un año",
)


def situation_summary(counts: Counts, crisis: str | None = None) -> str | None:
    """The counts in words, now or just before that crisis; None without data."""
    if not counts.with_position:
        return None
    tense = _NOW if crisis is None else _THEN
    sentence = _how_many_are_good(counts, tense)
    if crisis is None:
        sentence = sentence[0].upper() + sentence[1:]
    else:
        sentence = f"Justo antes de la crisis de {crisis}, {sentence}"
    if not counts.with_trend:
        return sentence
    return f"{sentence} {tense.in_a_year}, {_where_they_go(counts, tense)}"


def _how_many_are_good(counts: Counts, tense: _Tense) -> str:
    place = "en la mitad buena de su historia."
    if counts.with_position == 1:
        verb = tense.are[0] if counts.good else f"no {tense.are[0]}"
        return f"el único indicador con dato {verb} {place}"
    return (
        f"{_number(counts.good)} de los {counts.with_position} indicadores "
        f"{_verb(counts.good, tense.are)} {place}"
    )


def _where_they_go(counts: Counts, tense: _Tense) -> str:
    if counts.with_trend == 1:
        what = f"{tense.stay[0]} casi igual"
        if not counts.same:
            what = f"{tense.have_gone[0]} a {'mejor' if counts.better else 'peor'}"
        return f"el único que se puede comparar {what}."
    # Said only if it is not the total of the first sentence.
    total = (
        ""
        if counts.with_trend == counts.with_position
        else f"de los {counts.with_trend} que se pueden comparar, "
    )
    return (
        f"{total}{_number(counts.worse)} {_verb(counts.worse, tense.have_gone)} "
        f"a peor, {_number(counts.better)} a mejor y {_number(counts.same)} "
        f"{_verb(counts.same, tense.stay)} casi igual."
    )


def _number(amount: int) -> str:
    return str(amount) if amount else "ninguno"


def _verb(amount: int, forms: tuple[str, str]) -> str:
    """ "ninguno" goes with the singular."""
    return forms[amount > 1]


def _sign(amount: int) -> int:
    return (amount > 0) - (amount < 0)
