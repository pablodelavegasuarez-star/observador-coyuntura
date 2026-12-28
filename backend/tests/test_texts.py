"""The written texts are those of the tables of the screens specification.

Specification: docs/diseno/especificacion-pantallas.md, "Nombres públicos" and
section 4.5.
"""

from typing import get_args

from contract_helpers import DOCS, table

from observatorio.api.definitions import DEFINITIONS
from observatorio.api.indicator_models import IndicatorId
from observatorio.api.texts import TEXTS

SCREENS = (DOCS / "diseno" / "especificacion-pantallas.md").read_text(encoding="utf-8")
MAIN = [d for d in DEFINITIONS if d.breakdown_of is None]
BREAKDOWNS = [d for d in DEFINITIONS if d.breakdown_of is not None]


def test_every_indicator_has_its_texts() -> None:
    assert list(TEXTS) == list(get_args(IndicatorId))


def test_names_and_explanations_match_the_specification() -> None:
    rows = table(SCREENS, "Indicador en pantalla")

    assert [[d.texts.name, d.texts.what_it_measures] for d in MAIN] == [
        [name, what_it_measures] for name, _, what_it_measures in rows
    ]


def test_technical_names_match_the_specification() -> None:
    technical_names = {now: before for before, now in table(SCREENS, "Antes")}

    assert len(technical_names) == 7
    assert {
        d.texts.name: d.texts.technical_name
        for d in DEFINITIONS
        if d.texts.technical_name is not None
    } == technical_names


def test_breakdowns_measure_the_same_as_their_main_indicator() -> None:
    assert len(BREAKDOWNS) == 3
    for definition in BREAKDOWNS:
        assert definition.breakdown_of is not None
        main = TEXTS[definition.breakdown_of]
        assert definition.texts.what_it_measures == main.what_it_measures
