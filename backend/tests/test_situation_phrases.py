"""The sentences of GET /situation, with made-up counts.

Rules: docs/datos/especificacion-cuadro.md, section 13. "Case n" is the row n
of the cases validated by Pablo on 2027-01-01.
"""

import pytest

from observatorio.analytics.episodes import EPISODES
from observatorio.analytics.situation import GRADES_FROM, Counts
from observatorio.api.phrases import (
    CRISIS_HEADLINES,
    GRADE_TEXTS,
    situation_headline,
    situation_summary,
)

GOOD_HALF = "en la mitad buena de su historia."


@pytest.mark.parametrize(
    ("good", "better", "expected"),
    [
        (3, 1, "Más de la mitad está bien, pero son más los que empeoran"),
        (3, 2, "Más de la mitad está bien, y mejoran tantos como empeoran"),
        (3, 3, "Más de la mitad está bien, y son más los que mejoran"),
        (2, 1, "La mitad está bien, y son más los que empeoran"),
        (2, 2, "La mitad está bien, y mejoran tantos como empeoran"),
        (2, 3, "La mitad está bien, y son más los que mejoran"),
        (1, 1, "Menos de la mitad está bien, y son más los que empeoran"),
        (1, 2, "Menos de la mitad está bien, y mejoran tantos como empeoran"),
        (1, 3, "Menos de la mitad está bien, pero son más los que mejoran"),
    ],
)
def test_case_15_the_nine_headlines(good: int, better: int, expected: str) -> None:
    counts = Counts(good, 4 - good, better, 4 - better, 0)
    assert situation_headline(counts) == expected


def test_no_headline_without_positions_or_without_trends() -> None:
    assert situation_headline(Counts(0, 0, 0, 0, 0)) is None
    assert situation_headline(Counts(2, 1, 0, 0, 0)) is None


@pytest.mark.parametrize(
    ("counts", "today", "crisis"),
    [
        pytest.param(
            Counts(5, 6, 2, 4, 5),
            f"5 de los 11 indicadores están {GOOD_HALF} En el último año, "
            "4 han ido a peor, 2 a mejor y 5 siguen casi igual.",
            f"5 de los 11 indicadores estaban {GOOD_HALF} En un año, "
            "4 habían ido a peor, 2 a mejor y 5 seguían casi igual.",
            id="several",
        ),
        pytest.param(
            Counts(1, 2, 1, 1, 1),
            f"1 de los 3 indicadores está {GOOD_HALF} En el último año, "
            "1 ha ido a peor, 1 a mejor y 1 sigue casi igual.",
            f"1 de los 3 indicadores estaba {GOOD_HALF} En un año, "
            "1 había ido a peor, 1 a mejor y 1 seguía casi igual.",
            id="one",
        ),
        pytest.param(
            Counts(0, 11, 0, 0, 11),
            f"ninguno de los 11 indicadores está {GOOD_HALF} En el último año, "
            "ninguno ha ido a peor, ninguno a mejor y 11 siguen casi igual.",
            f"ninguno de los 11 indicadores estaba {GOOD_HALF} En un año, "
            "ninguno había ido a peor, ninguno a mejor y 11 seguían casi igual.",
            id="none",
        ),
        pytest.param(
            Counts(3, 8, 0, 11, 0),
            f"3 de los 11 indicadores están {GOOD_HALF} En el último año, "
            "11 han ido a peor, ninguno a mejor y ninguno sigue casi igual.",
            f"3 de los 11 indicadores estaban {GOOD_HALF} En un año, "
            "11 habían ido a peor, ninguno a mejor y ninguno seguía casi igual.",
            id="none-the-same",
        ),
        pytest.param(
            Counts(5, 6, 2, 4, 4),
            f"5 de los 11 indicadores están {GOOD_HALF} En el último año, de los 10 "
            "que se pueden comparar, 4 han ido a peor, 2 a mejor y 4 siguen casi "
            "igual.",
            f"5 de los 11 indicadores estaban {GOOD_HALF} En un año, de los 10 "
            "que se pueden comparar, 4 habían ido a peor, 2 a mejor y 4 seguían "
            "casi igual.",
            id="other-total",
        ),
        pytest.param(
            Counts(2, 1, 0, 1, 0),
            f"2 de los 3 indicadores están {GOOD_HALF} En el último año, el único "
            "que se puede comparar ha ido a peor.",
            f"2 de los 3 indicadores estaban {GOOD_HALF} En un año, el único "
            "que se puede comparar había ido a peor.",
            id="only-one-compared",
        ),
        pytest.param(
            Counts(1, 0, 0, 0, 1),
            f"el único indicador con dato está {GOOD_HALF} En el último año, el "
            "único que se puede comparar sigue casi igual.",
            f"el único indicador con dato estaba {GOOD_HALF} En un año, el "
            "único que se puede comparar seguía casi igual.",
            id="only-one-good",
        ),
        pytest.param(
            Counts(0, 1, 0, 0, 0),
            f"el único indicador con dato no está {GOOD_HALF}",
            f"el único indicador con dato no estaba {GOOD_HALF}",
            id="only-one-bad-and-no-trend",
        ),
    ],
)
def test_case_18_the_summary(counts: Counts, today: str, crisis: str) -> None:
    assert situation_summary(counts) == today[0].upper() + today[1:]
    assert (
        situation_summary(counts, "2008")
        == f"Justo antes de la crisis de 2008, {crisis}"
    )


def test_no_summary_without_positions() -> None:
    assert situation_summary(Counts(0, 0, 0, 0, 0)) is None


def test_every_crisis_has_its_headline_and_every_grade_its_text() -> None:
    assert list(CRISIS_HEADLINES) == [e.label for e in EPISODES]
    assert len(GRADE_TEXTS) == len(GRADES_FROM) + 1
