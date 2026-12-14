"""Idempotent synchronisation of a series' observations (rules R7 and R9)."""

from datetime import UTC, date, datetime
from decimal import Decimal

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from observatorio.storage.models import Observation, Series
from observatorio.storage.repository import (
    ObservationData,
    get_or_create_series,
    sync_observations,
)

# Fictitious series and values: the tests do not depend on real data.
FIRST_RUN = datetime(2026, 1, 15, 10, 0, tzinfo=UTC)
SECOND_RUN = datetime(2026, 2, 15, 10, 0, tzinfo=UTC)
JAN, FEB, MAR = date(2025, 1, 1), date(2025, 2, 1), date(2025, 3, 1)

BASE = [
    ObservationData(JAN, Decimal("10.5"), None),
    ObservationData(FEB, Decimal("10.4"), None),
    ObservationData(MAR, None, "c"),
]


@pytest.fixture
def series(session: Session) -> Series:
    return get_or_create_series(session, "eurostat", "TEST.M.SERIES", "M")


def _stored(session: Session, series: Series) -> dict[date, Observation]:
    rows = session.scalars(
        select(Observation).where(Observation.series_id == series.id)
    )
    return {row.period: row for row in rows}


def test_first_run_inserts_with_first_capture(session: Session, series: Series) -> None:
    result = sync_observations(session, series, BASE, FIRST_RUN)

    assert (result.inserted, result.revised, result.unchanged) == (3, 0, 0)
    assert result.deleted_periods == []
    stored = _stored(session, series)
    assert stored[MAR].value is None
    assert stored[MAR].source_flag == "c"
    assert {row.fetched_at for row in stored.values()} == {FIRST_RUN}
    assert {row.revised_at for row in stored.values()} == {None}


def test_second_identical_run_changes_nothing(session: Session, series: Series) -> None:
    sync_observations(session, series, BASE, FIRST_RUN)
    result = sync_observations(session, series, BASE, SECOND_RUN)

    assert (result.inserted, result.revised, result.unchanged) == (0, 0, 3)
    assert result.deleted_periods == []
    assert {row.revised_at for row in _stored(session, series).values()} == {None}


def test_same_number_with_other_scale_is_not_a_revision(
    session: Session, series: Series
) -> None:
    sync_observations(session, series, BASE, FIRST_RUN)
    again = [ObservationData(JAN, Decimal("10.50"), None), *BASE[1:]]
    assert sync_observations(session, series, again, SECOND_RUN).revised == 0


def test_revised_value_is_overwritten(session: Session, series: Series) -> None:
    sync_observations(session, series, BASE, FIRST_RUN)
    revised = [ObservationData(JAN, Decimal("10.6"), None), *BASE[1:]]
    result = sync_observations(session, series, revised, SECOND_RUN)

    assert (result.inserted, result.revised, result.unchanged) == (0, 1, 2)
    row = _stored(session, series)[JAN]
    assert row.value == Decimal("10.6")
    assert row.fetched_at == FIRST_RUN  # first capture is kept
    assert row.revised_at == SECOND_RUN


def test_flag_only_change_is_a_revision(session: Session, series: Series) -> None:
    sync_observations(session, series, BASE, FIRST_RUN)
    flagged = [ObservationData(JAN, Decimal("10.5"), "p"), *BASE[1:]]
    result = sync_observations(session, series, flagged, SECOND_RUN)

    assert result.revised == 1
    row = _stored(session, series)[JAN]
    assert (row.value, row.source_flag, row.revised_at) == (
        Decimal("10.5"),
        "p",
        SECOND_RUN,
    )


def test_value_published_after_missing_is_a_revision(
    session: Session, series: Series
) -> None:
    sync_observations(session, series, BASE, FIRST_RUN)
    filled = [*BASE[:2], ObservationData(MAR, Decimal("10.3"), None)]
    assert sync_observations(session, series, filled, SECOND_RUN).revised == 1
    row = _stored(session, series)[MAR]
    assert (row.value, row.source_flag) == (Decimal("10.3"), None)


def test_disappeared_period_is_deleted_and_reported(
    session: Session, series: Series
) -> None:
    sync_observations(session, series, BASE, FIRST_RUN)
    result = sync_observations(session, series, BASE[1:], SECOND_RUN)

    assert result.deleted_periods == [JAN]
    assert sorted(_stored(session, series)) == [FEB, MAR]


def test_repeated_period_is_refused(session: Session, series: Series) -> None:
    with pytest.raises(ValueError, match="repeat a period"):
        sync_observations(session, series, [BASE[0], BASE[0]], FIRST_RUN)


def test_series_is_created_once(session: Session, series: Series) -> None:
    again = get_or_create_series(session, "eurostat", "TEST.M.SERIES", "M")
    assert again.id == series.id


def test_series_frequency_mismatch_is_refused(session: Session, series: Series) -> None:
    with pytest.raises(ValueError, match="frequency"):
        get_or_create_series(session, "eurostat", "TEST.M.SERIES", "Q")
