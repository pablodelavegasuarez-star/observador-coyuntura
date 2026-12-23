"""Our calculations against what the sources publish, with real responses.

Rounding to the one decimal of the source happens only here. There is no
tolerance: every period must match exactly.
"""

from collections.abc import Callable
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

import eurostat_fixtures
import ine_fixtures
import pytest

from observatorio.analytics.changes import (
    ChangeUnit,
    monthly_change,
    quarterly_change,
    yearly_change,
)
from observatorio.analytics.records import Record, largest_fall, largest_rise
from observatorio.analytics.series import Frequency, Observation, Series
from observatorio.ingestion import eurostat, ine
from observatorio.ingestion.sources import SourceObservation


def _series(
    frequency: Frequency, observations: tuple[SourceObservation, ...]
) -> Series:
    return Series(
        frequency, tuple(Observation(o.period, o.value) for o in observations)
    )


def _gdp(unit: str) -> Series:
    entry = eurostat_fixtures.catalogue_entry_by_code(
        f"namq_10_gdp.Q.{unit}.SCA.B1GQ.ES"
    )
    payload = eurostat_fixtures.read_fixture(f"namq_10_gdp_{unit}_full.json")
    response = eurostat.parse_response(payload, entry)
    return _series(Frequency.QUARTERLY, response.observations)


def _unemployment() -> Series:
    response = eurostat.parse_response(
        eurostat_fixtures.read_fixture("une_rt_m_TOTAL_T_full.json"),
        eurostat_fixtures.catalogue_entry("TOTAL", "T"),
    )
    return _series(Frequency.MONTHLY, response.observations)


def _one_decimal(value: Decimal | None) -> Decimal | None:
    if value is None:
        return None
    return value.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)


@pytest.mark.parametrize(
    ("calculate", "published_unit", "first", "count"),
    [
        (quarterly_change, "CLV_PCH_PRE", date(1995, 4, 1), 126),
        (yearly_change, "CLV_PCH_SM", date(1996, 1, 1), 123),
    ],
)
def test_gdp_changes_match_eurostat(
    calculate: Callable[[Series, ChangeUnit], Series],
    published_unit: str,
    first: date,
    count: int,
) -> None:
    ours = calculate(_gdp("CLV20_MEUR"), ChangeUnit.PERCENT)
    published = [o for o in _gdp(published_unit).observations if o.value is not None]
    # The whole published history is compared, not an empty or cut list.
    assert (published[0].period, len(published)) == (first, count)
    mismatches = [
        (o.period, o.value, ours.value_at(o.period))
        for o in published
        if _one_decimal(ours.value_at(o.period)) != o.value
    ]
    assert mismatches == []


def test_home_sales_yearly_change_matches_the_ine() -> None:
    # Published: "disminuyeron un 22,4% respecto a octubre de 2025"
    # https://www.ine.es/dyngs/Prensa/ETDP1026.htm (read on 2026-12-23).
    observations = ine.parse_data(
        ine_fixtures.read_fixture(ine_fixtures.DATA), ine_fixtures.home_sales_entry()
    )
    changes = yearly_change(
        _series(Frequency.MONTHLY, observations), ChangeUnit.PERCENT
    )
    assert _one_decimal(changes.value_at(date(2026, 10, 1))) == Decimal("-22.4")


def test_unemployment_records_since_2000() -> None:
    # Not published by Eurostat: calculated from its real series.
    yearly = yearly_change(_unemployment(), ChangeUnit.POINTS)
    assert largest_fall(yearly) == Record(
        Decimal("-2.9"), (date(2015, 11, 1), date(2016, 1, 1), date(2021, 12, 1))
    )
    assert largest_rise(yearly) == Record(Decimal("8.0"), (date(2009, 3, 1),))
    monthly = monthly_change(_unemployment(), ChangeUnit.POINTS)
    assert largest_rise(monthly) == Record(Decimal("1.1"), (date(2009, 1, 1),))
    assert largest_fall(monthly) == Record(Decimal("-0.5"), (date(2021, 9, 1),))
