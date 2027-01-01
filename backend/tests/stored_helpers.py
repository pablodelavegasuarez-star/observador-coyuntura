"""Store made-up series in the test database, for the tests of the endpoints."""

from datetime import datetime
from decimal import Decimal

from sqlalchemy import Engine
from sqlalchemy.orm import Session

from observatorio.analytics.series import Frequency, shift_months
from observatorio.api.definitions import Definition
from observatorio.api.periods import parse_period, period_text
from observatorio.storage.repository import (
    ObservationData,
    get_or_create_series,
    sync_observations,
)

Values = dict[str, str | None]


def ingest(
    engine: Engine,
    definition: Definition,
    values: Values,
    at: datetime,
    code: str | None = None,
) -> None:
    """Store a whole answer of the source as the daily ingestion does."""
    observations = []
    for text, value in values.items():
        period = parse_period(text, definition.frequency)
        assert period is not None, text
        observations.append(
            ObservationData(period, None if value is None else Decimal(value), None)
        )
    with Session(engine) as session, session.begin():
        series = get_or_create_series(
            session,
            definition.source.code,
            code or definition.series_code,
            definition.frequency.value,
        )
        series.last_fetched_at = at
        sync_observations(session, series, observations, at)


def history(definition: Definition, count: int = 30, start: str = "") -> Values:
    """That many periods, up and down."""
    monthly = definition.frequency is Frequency.MONTHLY
    first = parse_period(
        start or ("2023-01" if monthly else "2018-Q1"), definition.frequency
    )
    assert first is not None
    return {
        period_text(
            shift_months(first, i * definition.frequency.months), definition.frequency
        ): str(100 + i * 7 % 11)
        for i in range(count)
    }
