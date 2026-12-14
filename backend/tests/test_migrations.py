"""The migrations build the schema from scratch, match the models, and undo cleanly."""

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect


def test_upgrade_check_and_downgrade_on_empty_database(
    empty_database: Engine, alembic_config: Config
) -> None:
    with empty_database.begin() as connection:
        alembic_config.attributes["connection"] = connection
        command.upgrade(alembic_config, "head")
        assert set(inspect(connection).get_table_names()) == {
            "alembic_version",
            "series",
            "observations",
        }

        # Models and migrations match: raises if autogenerate would emit
        # new operations (https://alembic.sqlalchemy.org/en/latest/autogenerate.html).
        command.check(alembic_config)

        command.downgrade(alembic_config, "base")
        assert inspect(connection).get_table_names() == ["alembic_version"]

        # Leave the test database empty for the next run.
        connection.exec_driver_sql("DROP TABLE alembic_version")
