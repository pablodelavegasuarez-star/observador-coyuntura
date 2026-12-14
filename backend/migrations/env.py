"""Alembic migration environment (ADR-013).

The connection string never lives in alembic.ini: it comes from the
DATABASE_URL environment variable. The tests pass their own connection via
``config.attributes["connection"]`` (Alembic cookbook, "Sharing a Connection
across one or more programmatic migration commands").
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import Connection

from observatorio.storage.database import create_database_engine, read_database_url
from observatorio.storage.models import Base

config = context.config

# Logging as configured in alembic.ini (shows each migration as it runs).
if config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata

# Autogenerate options used by "alembic revision --autogenerate" and
# "alembic check" to compare the models with the database:
# - the opt-in plugin detects added or removed CHECK constraints by name;
# - server defaults are compared too.
# See https://alembic.sqlalchemy.org/en/latest/autogenerate.html
AUTOGENERATE_PLUGINS = ["alembic.autogenerate.*", "alembic.ext.checkconstraint_byname"]


def run_migrations_offline() -> None:
    """Emit the migration SQL to stdout instead of running it (--sql)."""
    context.configure(
        url=read_database_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_on(connection: Connection) -> None:
    """Run the migrations on an open connection."""
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_server_default=True,
        autogenerate_plugins=AUTOGENERATE_PLUGINS,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run the migrations against a live database."""
    shared_connection = config.attributes.get("connection")
    if isinstance(shared_connection, Connection):
        run_migrations_on(shared_connection)
        return

    engine = create_database_engine(read_database_url())
    try:
        with engine.connect() as connection:
            run_migrations_on(connection)
    finally:
        engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
