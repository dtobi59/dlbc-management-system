from pathlib import Path
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, event, text, inspect
from app.core.models import profiles, metadata


def make_engine(url):
    sqlite = url.startswith("sqlite")
    options = (
        {}
        if sqlite
        else dict(pool_timeout=5, pool_size=5, max_overflow=5, hide_parameters=True)
    )
    engine = create_engine(
        url,
        **options,
        pool_pre_ping=True,
        connect_args={"check_same_thread": False}
        if sqlite
        else {
            "connect_timeout": 5,
            "options": "-c statement_timeout=15000 -c lock_timeout=5000",
        },
    )
    if sqlite:

        @event.listens_for(engine, "connect")
        def configure(dbapi_connection, _):
            dbapi_connection.isolation_level = None
            dbapi_connection.execute("PRAGMA foreign_keys=ON")

        @event.listens_for(engine, "begin")
        def begin(conn):
            conn.exec_driver_sql("BEGIN IMMEDIATE")

    return engine


def initialize(url):
    engine = make_engine(url)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    if url.startswith("sqlite"):
        with engine.begin() as conn:
            config.attributes["connection"] = conn
            command.upgrade(config, "head")
    else:
        with engine.connect() as conn:
            if not inspect(conn).has_table("alembic_version"):
                raise RuntimeError("Run alembic upgrade head before starting the API")
            result = conn.execute(
                text("SELECT version_num FROM alembic_version")
            ).scalar_one_or_none()
            if result != ScriptDirectory.from_config(config).get_current_head():
                raise RuntimeError("Run alembic upgrade head before starting the API")
    return engine
