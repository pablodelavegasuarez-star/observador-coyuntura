"""GET /front-page: read the 15 indicators, apply the rule, write the texts.

Contract: docs/api/contrato-indicadores.md. The rule is in
analytics/front_page.py, that of the questions in analytics/questions.py and
the sentences in phrases.py; here they only meet.
"""

import logging
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from typing import Annotated, Final

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError

from observatorio.analytics.changes import (
    UndefinedChangeError,
    monthly_change,
    quarterly_change,
    yearly_change,
)
from observatorio.analytics.front_page import (
    Candidate,
    ChangeKind,
    choose_front_page,
)
from observatorio.analytics.percentiles import percentile
from observatorio.analytics.questions import is_growing, is_higher
from observatorio.analytics.series import (
    HISTORY_START,
    Frequency,
    Observation,
    Series,
    shift_months,
)
from observatorio.api.answers import (
    NotLoadedError,
    changes_up_to_latest,
    checked_history,
    day_in_madrid,
    rounded_number,
)
from observatorio.api.definitions import DEFINITIONS, Definition
from observatorio.api.errors import (
    FRONT_PAGE_PATH,
    NOT_ALLOWED,
    UNAVAILABLE,
    UNKNOWN_PARAMETER,
    describe,
    error_in_openapi,
    get_engine,
)
from observatorio.api.front_page_models import (
    ChangeField,
    FrontPageResponse,
    LatestUpdate,
    Lead,
    Question,
    UnusualIndicator,
    YearBefore,
)
from observatorio.api.periods import period_text
from observatorio.api.phrases import (
    ANSWERS,
    HEADLINES,
    QUESTIONS,
    headline,
    rarity_phrase,
)
from observatorio.storage.queries import CapturedSeries, read_captured_series

# The breakdowns of the unemployment rate do not take part (4.1).
MAIN: Final = tuple(d for d in DEFINITIONS if d.breakdown_of is None)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["front page"])

Captured = Mapping[tuple[str, str], CapturedSeries]


@dataclass(frozen=True)
class _Facts:
    """What the front page needs to know about one indicator, not rounded."""

    definition: Definition
    history: Series
    captured_on: date
    # Only the changes that the indicator has.
    changes: Mapping[ChangeKind, Series]

    @property
    def latest(self) -> Observation:
        return self.history.observations[-1]

    @property
    def candidate(self) -> Candidate:
        percentiles = {kind: percentile(s) for kind, s in self.changes.items()}
        return Candidate(
            self.definition.id,
            self.captured_on,
            self.latest.value is not None,
            percentiles.get(ChangeKind.SHORT),
            percentiles.get(ChangeKind.YEARLY),
        )

    @property
    def headline(self) -> str:
        assert self.latest.value is not None, "the rule leaves out the empty ones"
        changes = self.changes[HEADLINES[self.definition.id].change]
        change = changes.observations[-1].value
        return headline(self.definition, self.latest.value, change, self.latest.period)

    def rarity_phrase(self, kind: ChangeKind) -> str:
        changes = self.changes[kind]
        change, share = changes.observations[-1].value, percentile(changes)
        assert change is not None and share is not None, "it has a percentile"
        first_year = next(
            o.period.year
            for o in changes.observations
            if o.period >= HISTORY_START and o.value is not None
        )
        return rarity_phrase(self.definition, change, share, first_year)

    def field(self, kind: ChangeKind) -> ChangeField:
        """The field of GET /indicators/{id} that has that change."""
        if kind is ChangeKind.YEARLY:
            return "yearly_change"
        is_monthly = self.definition.frequency is Frequency.MONTHLY
        return "monthly_change" if is_monthly else "quarterly_change"

    @property
    def question(self) -> Question:
        """The yearly change decides that of gdp; the level, the others."""
        d = self.definition
        if d.id == "gdp":
            measure, decimals = self.changes[ChangeKind.YEARLY], d.change_decimals
            answer = is_growing(measure.observations[-1].value, decimals)
        else:
            measure, decimals = self.history, d.level_decimals
            answer = is_higher(measure, d.calculation_unit, d.change_decimals)
        year_before = shift_months(self.latest.period, -12)
        return Question(
            id=d.id,
            question=QUESTIONS[d.id],
            answer=ANSWERS[answer],
            year_before=YearBefore(
                period=period_text(year_before, d.frequency),
                value=rounded_number(measure.value_at(year_before), decimals),
            ),
        )


# With a final slash it answers the same, but OpenAPI only shows one address.
@router.get(f"{FRONT_PAGE_PATH}/", include_in_schema=False)
@router.get(
    FRONT_PAGE_PATH,
    summary="Qué destaca la portada",
    description="Qué indicador abre, cuáles se salen de lo normal y cuáles se "
    "han actualizado, con sus textos, y seis preguntas sobre el último año con "
    "su respuesta. Los datos se piden a `/indicators/{id}`. "
    "No admite parámetros. Cualquier método distinto de GET responde 405: "
    f"«{NOT_ALLOWED}»",
    response_description="Los indicadores de cada apartado, en orden",
    responses={
        422: error_in_openapi("Lleva algún parámetro", UNKNOWN_PARAMETER),
        503: error_in_openapi("No hay datos disponibles", UNAVAILABLE),
    },
)
def read_front_page(
    request: Request, engine: Annotated[Engine | None, Depends(get_engine)]
) -> FrontPageResponse:
    """The front page, from a single consistent read of the database."""
    if request.query_params:
        raise HTTPException(422, UNKNOWN_PARAMETER)
    if engine is None:
        logger.error("Front page not available: the database is not configured")
        raise HTTPException(503, UNAVAILABLE)
    keys = [(d.source.code, code) for d in MAIN for code in d.series_codes]
    try:
        captured = read_captured_series(engine, keys)
    except SQLAlchemyError as error:
        logger.error("Front page not available: database error %s", describe(error))
        raise HTTPException(503, UNAVAILABLE) from None
    facts: dict[str, _Facts] = {}
    for definition in MAIN:
        # Only the expected failures leave an indicator out: any other error
        # is a defect of ours and must be seen as one.
        try:
            facts[definition.id] = _facts(definition, captured)
        except (NotLoadedError, UndefinedChangeError) as error:
            logger.error("Front page without %s: %s", definition.id, error)
    if not facts:
        logger.error("Front page not available: no indicator could be calculated")
        raise HTTPException(503, UNAVAILABLE)
    return _answer(facts)


def _facts(definition: Definition, captured: Captured) -> _Facts:
    source = definition.source.code
    series = {
        code: captured[source, code]
        for code in definition.series_codes
        if (source, code) in captured
    }
    stored = {code: found.stored for code, found in series.items()}
    history = checked_history(definition, stored)
    captured_at = series[definition.series_code].last_period_captured_at
    assert captured_at is not None, "a checked history has observations"
    short = (
        monthly_change
        if definition.frequency is Frequency.MONTHLY
        else quarterly_change
    )
    return _Facts(
        definition,
        history,
        day_in_madrid(captured_at),
        {
            kind: changes_up_to_latest(definition, origin, calculate, history, stored)
            for kind, origin, calculate in (
                (ChangeKind.SHORT, definition.short_change, short),
                (ChangeKind.YEARLY, definition.yearly_change, yearly_change),
            )
            if origin is not None
        },
    )


def _answer(facts: Mapping[str, _Facts]) -> FrontPageResponse:
    page = choose_front_page([found.candidate for found in facts.values()])
    lead = None if page.lead is None else facts[page.lead]
    return FrontPageResponse(
        lead=None
        if lead is None
        else Lead(
            id=lead.definition.id,
            headline=lead.headline,
            change=lead.field(HEADLINES[lead.definition.id].change),
        ),
        unusual=[
            UnusualIndicator(
                id=facts[unusual.indicator].definition.id,
                change=facts[unusual.indicator].field(unusual.change),
                phrase=facts[unusual.indicator].rarity_phrase(unusual.change),
            )
            for unusual in page.unusual
        ],
        latest_updates=[
            LatestUpdate(
                id=facts[indicator].definition.id,
                headline=facts[indicator].headline,
                first_captured_on=facts[indicator].captured_on,
            )
            for indicator in page.latest_updates
        ],
        questions=[
            facts[indicator].question for indicator in QUESTIONS if indicator in facts
        ],
    )
