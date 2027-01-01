"""GET /situation: which indicators are good or bad, now and in the past.

Contract: docs/api/contrato-indicadores.md. The calculation is in
analytics/situation.py and the sentences in phrases.py; here is what each
indicator measures and which way is better (docs/datos/especificacion-cuadro.md,
section 13).
"""

import logging
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Annotated, Final

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import Engine
from sqlalchemy.exc import SQLAlchemyError

from observatorio.analytics.changes import UndefinedChangeError, yearly_change
from observatorio.analytics.episodes import EPISODES, Episode
from observatorio.analytics.series import Frequency, Series, end_of_quarter
from observatorio.analytics.situation import (
    Assessment,
    Better,
    Counts,
    Criterion,
    Position,
    Situation,
    assess,
    complete_quarters,
    count,
)
from observatorio.api.answers import (
    PERCENTILE_DECIMALS,
    NotLoadedError,
    changes_up_to_latest,
    checked_history,
    rounded_number,
)
from observatorio.api.definitions import DEFINITIONS, Calculated, Definition
from observatorio.api.errors import (
    NOT_ALLOWED,
    SITUATION_PATH,
    UNAVAILABLE,
    UNKNOWN_PARAMETER,
    describe,
    error_in_openapi,
    get_engine,
)
from observatorio.api.indicator_models import IndicatorId, QuarterlyEpisode
from observatorio.api.periods import period_text
from observatorio.api.phrases import (
    CRISIS_HEADLINES,
    GRADE_TEXTS,
    situation_headline,
    situation_summary,
)
from observatorio.api.situation_models import (
    CrisisSituation,
    GradeText,
    IndicatorSituation,
    JudgedIndicator,
    MeasureName,
    NotJudgedIndicator,
    QuarterPosition,
    QuarterSituation,
    SituationCounts,
    SituationResponse,
    TodaySituation,
)
from observatorio.storage.queries import CapturedSeries, read_captured_series


@dataclass(frozen=True)
class Rule:
    """What is measured of an indicator and which way is better."""

    measure: MeasureName
    criterion: Criterion


_HIGHER: Final = Criterion(Better.HIGHER)
_LOWER: Final = Criterion(Better.LOWER)

# The sources of each direction are in section 13 of the specification.
RULES: Final[Mapping[IndicatorId, Rule]] = {
    "gdp": Rule("yearly_change", _HIGHER),
    "industrial-production": Rule("yearly_change", _HIGHER),
    "capital-goods-production": Rule("yearly_change", _HIGHER),
    "household-consumption": Rule("yearly_change", _HIGHER),
    "unemployment-rate": Rule("level", _LOWER),
    "construction-employment-expectations": Rule("level", _HIGHER),
    "consumer-confidence": Rule("level", _HIGHER),
    "capacity-utilisation": Rule("level", _HIGHER),
    "doubtful-loans-ratio": Rule("level", _LOWER),
    "ten-year-bond-yield": Rule("level", _LOWER),
    "inflation": Rule("level", Criterion(Better.CLOSER_TO_TARGET, Decimal(2))),
}
JUDGED: Final = tuple(d for d in DEFINITIONS if d.id in RULES)
# The breakdowns of the unemployment rate are not main indicators.
NOT_JUDGED: Final = tuple(
    d for d in DEFINITIONS if d.id not in RULES and d.breakdown_of is None
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["situation"])


@dataclass(frozen=True)
class _Judged:
    """One indicator with its whole history already assessed."""

    definition: Definition
    measure: Series
    assessment: Assessment

    @property
    def rule(self) -> Rule:
        return RULES[self.definition.id]

    @property
    def decimals(self) -> int:
        d = self.definition
        return d.level_decimals if self.rule.measure == "level" else d.change_decimals

    @property
    def last_period(self) -> date:
        return self.measure.observations[-1].period


# With a final slash it answers the same, but OpenAPI only shows one address.
@router.get(f"{SITUATION_PATH}/", include_in_schema=False)
@router.get(
    SITUATION_PATH,
    summary="Qué indicadores están bien o mal, y cuáles van a mejor o a peor",
    description="Once indicadores frente a su propia historia desde 2000: hoy, "
    "justo antes de cada crisis y trimestre a trimestre. No admite parámetros. "
    f"Cualquier método distinto de GET responde 405: «{NOT_ALLOWED}»",
    response_description="La situación de cada indicador, con los recuentos",
    responses={
        422: error_in_openapi("Lleva algún parámetro", UNKNOWN_PARAMETER),
        503: error_in_openapi("No hay datos disponibles", UNAVAILABLE),
    },
)
def read_situation(
    request: Request, engine: Annotated[Engine | None, Depends(get_engine)]
) -> SituationResponse:
    """The whole answer, from a single consistent read of the database."""
    if request.query_params:
        raise HTTPException(422, UNKNOWN_PARAMETER)
    if engine is None:
        logger.error("Situation not available: the database is not configured")
        raise HTTPException(503, UNAVAILABLE)
    keys = [(d.source.code, code) for d in JUDGED for code in d.series_codes]
    try:
        captured = read_captured_series(engine, keys)
    except SQLAlchemyError as error:
        logger.error("Situation not available: database error %s", describe(error))
        raise HTTPException(503, UNAVAILABLE) from None
    judged = []
    for definition in JUDGED:
        # Only the expected failures leave an indicator out: any other error
        # is a defect of ours and must be seen as one.
        try:
            judged.append(_judge(definition, captured))
        except (NotLoadedError, UndefinedChangeError) as error:
            logger.error("Situation without %s: %s", definition.id, error)
    if not judged:
        logger.error("Situation not available: no indicator could be calculated")
        raise HTTPException(503, UNAVAILABLE)
    return _answer(judged)


def _judge(
    definition: Definition, captured: Mapping[tuple[str, str], CapturedSeries]
) -> _Judged:
    source = definition.source.code
    stored = {
        code: captured[source, code].stored
        for code in definition.series_codes
        if (source, code) in captured
    }
    measure = checked_history(definition, stored)
    rule = RULES[definition.id]
    if rule.measure == "yearly_change":
        origin = definition.yearly_change
        assert origin is not None, "the rule asks for a change that it has"
        measure = changes_up_to_latest(
            definition, origin, yearly_change, measure, stored
        )
    return _Judged(definition, measure, assess(measure, rule.criterion))


def _answer(judged: Sequence[_Judged]) -> SituationResponse:
    today = [j.assessment.at(j.last_period) for j in judged]
    counts = count(today)
    return SituationResponse(
        indicators=[_indicator(j) for j in judged],
        not_judged=[NotJudgedIndicator(id=d.id, name=d.texts.name) for d in NOT_JUDGED],
        grades=[
            GradeText(grade=grade, text=text)
            for grade, text in enumerate(GRADE_TEXTS, start=1)
        ],
        episodes=[
            QuarterlyEpisode(
                label=episode.label,
                first_quarter=period_text(quarters[0], Frequency.QUARTERLY),
                last_quarter=period_text(quarters[-1], Frequency.QUARTERLY),
            )
            for episode in EPISODES
            if (quarters := episode.recession_periods(Frequency.QUARTERLY))
        ],
        today=TodaySituation(
            headline=situation_headline(counts),
            summary=situation_summary(counts),
            counts=_counts(counts),
            indicators=_indicators(judged, today),
        ),
        before_crises=[_before(judged, episode) for episode in EPISODES],
        quarters=[
            _quarter(judged, quarter)
            for quarter in complete_quarters([j.measure for j in judged])
        ],
    )


def _before(judged: Sequence[_Judged], episode: Episode) -> CrisisSituation:
    situations = [
        j.assessment.at(episode.reference_point(j.definition.frequency)) for j in judged
    ]
    counts = count(situations)
    return CrisisSituation(
        label=episode.label,
        headline=CRISIS_HEADLINES[episode.label],
        summary=situation_summary(counts, episode.label),
        counts=_counts(counts),
        indicators=_indicators(judged, situations),
    )


def _indicator(judged: _Judged) -> JudgedIndicator:
    definition, rule = judged.definition, judged.rule
    is_level = rule.measure == "level"
    target = rule.criterion.target
    return JudgedIndicator(
        id=definition.id,
        name=definition.texts.name,
        frequency=definition.frequency.value,
        measure=rule.measure,
        unit=definition.unit if is_level else definition.change_unit,
        decimals=judged.decimals,
        calculated=not is_level and isinstance(definition.yearly_change, Calculated),
        better=rule.criterion.better.value,
        target=None if target is None else float(target),
    )


def _indicators(
    judged: Sequence[_Judged], situations: Sequence[Situation]
) -> list[IndicatorSituation]:
    return [
        IndicatorSituation(
            id=j.definition.id,
            period=period_text(found.period, j.definition.frequency),
            value=rounded_number(found.value, j.decimals),
            position=_share(found.position),
            position_year_before=_share(found.year_before),
            position_change=rounded_number(found.change, PERCENTILE_DECIMALS),
            is_good=None if found.position is None else found.position.is_good,
            trend=None if found.trend is None else found.trend.value,
            grade=None if found.position is None else found.position.grade,
            grade_text=None
            if found.position is None
            else GRADE_TEXTS[found.position.grade - 1],
        )
        for j, found in zip(judged, situations, strict=True)
    ]


def _quarter(judged: Sequence[_Judged], quarter: date) -> QuarterSituation:
    situations = [
        j.assessment.at(end_of_quarter(quarter, j.definition.frequency)) for j in judged
    ]
    return QuarterSituation(
        period=period_text(quarter, Frequency.QUARTERLY),
        counts=_counts(count(situations)),
        indicators=[
            QuarterPosition(
                id=j.definition.id,
                position=_share(found.position),
                grade=None if found.position is None else found.position.grade,
            )
            for j, found in zip(judged, situations, strict=True)
        ],
    )


def _share(position: Position | None) -> float | None:
    """The position as it is sent; what it decides uses the exact one."""
    return rounded_number(
        None if position is None else position.share, PERCENTILE_DECIMALS
    )


def _counts(counts: Counts) -> SituationCounts:
    return SituationCounts(
        good=counts.good,
        bad=counts.bad,
        with_position=counts.with_position,
        better=counts.better,
        worse=counts.worse,
        same=counts.same,
        with_trend=counts.with_trend,
    )
