"""Create the series catalogue and observations tables.

Generated with autogenerate and reviewed by hand against the models in
observatorio.storage.models.

Revision ID: c3714ffaeae0
Revises:
Create Date: 2026-12-14 20:45:37.146551

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c3714ffaeae0"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "series",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("source", sa.Text(), nullable=False),
        sa.Column("source_code", sa.Text(), nullable=False),
        sa.Column("frequency", sa.Text(), nullable=False),
        sa.Column("source_updated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_fetched_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("frequency IN ('M', 'Q')", name=op.f("ck_series_frequency")),
        sa.CheckConstraint(
            "source IN ('eurostat', 'ine', 'bde')", name=op.f("ck_series_source")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_series")),
        sa.UniqueConstraint(
            "source", "source_code", name=op.f("uq_series_source_source_code")
        ),
    )
    op.create_table(
        "observations",
        sa.Column("series_id", sa.BigInteger(), nullable=False),
        sa.Column("period", sa.Date(), nullable=False),
        sa.Column("value", sa.Numeric(), nullable=True),
        sa.Column("source_flag", sa.Text(), nullable=True),
        sa.Column("fetched_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revised_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "EXTRACT(DAY FROM period) = 1",
            name=op.f("ck_observations_period_first_day"),
        ),
        sa.ForeignKeyConstraint(
            ["series_id"],
            ["series.id"],
            name=op.f("fk_observations_series_id_series"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("series_id", "period", name=op.f("pk_observations")),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("observations")
    op.drop_table("series")
