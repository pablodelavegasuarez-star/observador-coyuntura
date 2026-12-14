"""Database models for the series catalogue and their observations.

The database stores only what the source publishes. Variations published by
the source are series of their own (rule R8 of docs/datos/especificacion-cuadro.md);
anything we compute (variations, percentiles, comparisons) is computed by
`analytics` and never stored.
"""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Identity,
    MetaData,
    Numeric,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Deterministic constraint names, so migrations can refer to them by name.
# See https://alembic.sqlalchemy.org/en/latest/naming.html
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Declarative base shared by every model."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Series(Base):
    """One series as published by its source (catalogue entry)."""

    __tablename__ = "series"
    __table_args__ = (
        UniqueConstraint("source", "source_code"),
        # Adding a new source requires a migration on purpose.
        CheckConstraint("source IN ('eurostat', 'ine', 'bde')", name="source"),
        # M = monthly, Q = quarterly.
        CheckConstraint("frequency IN ('M', 'Q')", name="frequency"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    source: Mapped[str] = mapped_column(Text)
    source_code: Mapped[str] = mapped_column(Text)
    frequency: Mapped[str] = mapped_column(Text)
    # Last update date given by the source (spec §8); NULL if the source has none.
    source_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Last time we downloaded this series.
    last_fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Observation(Base):
    """One value of a series for one period, exactly as the source gives it.

    The primary key (series_id, period) allows a single observation per series
    and period: it is the basis of idempotent ingestion (ADR-014).
    """

    __tablename__ = "observations"
    __table_args__ = (
        # The period is the first day of the period (2025Q3 -> 2025-07-01);
        # the frequency lives in the series.
        CheckConstraint("EXTRACT(DAY FROM period) = 1", name="period_first_day"),
    )

    series_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("series.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    period: Mapped[date] = mapped_column(Date, primary_key=True)
    # Exact decimal, never floating point. NULL when the source publishes ":"
    # (no value); the row is kept with its flag.
    value: Mapped[Decimal | None] = mapped_column(Numeric(asdecimal=True))
    # Flag exactly as the source gives it (e.g. Eurostat "p"); NULL if none (R7).
    source_flag: Mapped[str | None] = mapped_column(Text)
    # Revisions (rule R7):
    # - fetched_at: when we captured this observation for the FIRST time. It is
    #   not rewritten on later downloads (see Series.last_fetched_at).
    # - revised_at: last time we detected that the value OR the flag changed
    #   and overwrote it. NULL if it never changed.
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revised_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
