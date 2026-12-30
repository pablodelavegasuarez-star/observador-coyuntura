"""Build the answer of GET /indicators/{id}/moments.

Every calculation is done by analytics with exact values; numbers are rounded
here at the end, when they are written in the answer.
"""

from datetime import date
from typing import TypedDict

from observatorio.analytics.moments import RecordPeriod, compare_moments
from observatorio.analytics.series import Frequency
from observatorio.api.answers import Stored, checked_history, rounded_number
from observatorio.api.definitions import Definition
from observatorio.api.indicator_models import (
    ChangeUnitText,
    ComparisonBasisText,
    IndicatorId,
)
from observatorio.api.moments_models import (
    MonthlyCurrent,
    MonthlyMoment,
    MonthlyMomentsResponse,
    MonthlyRecord,
    QuarterlyCurrent,
    QuarterlyMoment,
    QuarterlyMomentsResponse,
    QuarterlyRecord,
)
from observatorio.api.periods import period_text


class _CommonFields(TypedDict):
    """Fields with the same type in the monthly and the quarterly answers."""

    id: IndicatorId
    basis: ComparisonBasisText
    unit: str
    difference_unit: ChangeUnitText
    level_decimals: int
    change_decimals: int
    minimum: float | None
    maximum: float | None


def build_moments_answer(
    definition: Definition, stored: Stored
) -> MonthlyMomentsResponse | QuarterlyMomentsResponse:
    """The answer of the contract.

    NotLoadedError if a series is missing, as in the answer of the indicator,
    and UndefinedChangeError if a percent difference has a zero or negative
    base (rule R4).
    """
    found = compare_moments(
        checked_history(definition, stored),
        definition.comparison_basis,
        definition.calculation_unit,
        definition.level_decimals,
    )
    levels, differences = definition.level_decimals, definition.change_decimals
    common = _CommonFields(
        id=definition.id,
        basis=definition.comparison_basis.value,
        unit=definition.unit,
        difference_unit=definition.change_unit,
        level_decimals=levels,
        change_decimals=differences,
        minimum=rounded_number(found.minimum, levels),
        maximum=rounded_number(found.maximum, levels),
    )

    def text(period: date) -> str:
        return period_text(period, definition.frequency)

    current = text(found.current.period)
    current_value = rounded_number(found.current.value, levels)
    moments = [
        (
            text(m.period),
            rounded_number(m.value, levels),
            rounded_number(m.difference, differences),
        )
        for m in found.moments
    ]

    if definition.frequency is Frequency.MONTHLY:

        def month(record: RecordPeriod | None) -> MonthlyRecord | None:
            if record is None:
                return None
            return MonthlyRecord(
                period=text(record.period), is_current=record.is_current
            )

        return MonthlyMomentsResponse(
            **common,
            frequency="M",
            current=MonthlyCurrent(period=current, value=current_value),
            highest=month(found.highest),
            lowest=month(found.lowest),
            moments=[
                MonthlyMoment(period=period, value=value, difference=difference)
                for period, value, difference in moments
            ],
        )

    def quarter(record: RecordPeriod | None) -> QuarterlyRecord | None:
        if record is None:
            return None
        return QuarterlyRecord(period=text(record.period), is_current=record.is_current)

    return QuarterlyMomentsResponse(
        **common,
        frequency="Q",
        current=QuarterlyCurrent(period=current, value=current_value),
        highest=quarter(found.highest),
        lowest=quarter(found.lowest),
        moments=[
            QuarterlyMoment(period=period, value=value, difference=difference)
            for period, value, difference in moments
        ],
    )
