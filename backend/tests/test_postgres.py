"""Opt-in PostgreSQL integration test. Use an EMPTY disposable database only."""
import os
import copy
import pytest
from sqlalchemy import inspect, text, select
from alembic import command
from alembic.config import Config
from app import DEFAULT
from app.core.database import make_engine
from app.core import models as m
from test_relational import legacy_database, sample_attendance, session, put


@pytest.mark.skipif(not os.getenv('DLBC_TEST_POSTGRES_URL'), reason='Requires disposable PostgreSQL database')
def test_postgres_upgrade_rls_and_write():
    url = os.environ['DLBC_TEST_POSTGRES_URL']
    engine = make_engine(url)
    assert engine.dialect.name == 'postgresql'
    assert inspect(engine).get_table_names() == [], 'Use a new empty test database; never production'
    with engine.begin() as conn:
        for role in ('anon','authenticated'):
            if not conn.execute(text('SELECT 1 FROM pg_roles WHERE rolname=:role'),{'role':role}).first():
                conn.execute(text(f'CREATE ROLE {role} NOLOGIN'))
    state = copy.deepcopy(DEFAULT)
    state['attendance'] = [sample_attendance()]
    state["people"]=[{"id":"p","category":"Worker","fullName":"Synthetic","units":["Music"]}]
    invalid=copy.deepcopy(state)
    invalid["people"][0]["unknown"]="incompatible"
    legacy_database(url,invalid)
    with pytest.raises(ValueError,match="Unsupported fields"):
        with engine.begin() as conn:
            cfg = Config("alembic.ini")
            cfg.attributes["connection"] = conn
            command.upgrade(cfg,"head")
    assert set(inspect(engine).get_table_names())=={"dlbc_profiles","dlbc_portal_state"}
    from sqlalchemy import Table, MetaData
    legacy=Table("dlbc_portal_state",MetaData(),autoload_with=engine)
    with engine.begin() as conn:
        assert conn.scalar(select(legacy.c.data))==invalid
        conn.execute(legacy.update().where(legacy.c.id==1).values(data=state))
    with engine.begin() as conn:
        cfg = Config('alembic.ini')
        cfg.attributes['connection'] = conn
        command.upgrade(cfg,'head')
    app,c = session(url)
    assert c.get('/state').json()['data'] == state
    assert c.get('/state').json()['version'] == 19
    with engine.begin() as conn:
        for name in [*m.metadata.tables,'dlbc_portal_state','alembic_version']:
            assert conn.execute(text('SELECT relrowsecurity FROM pg_class WHERE oid=to_regclass(:name)'),{'name':name}).scalar_one()
            for role in ('anon','authenticated'):
                assert not conn.execute(text("SELECT has_table_privilege(:role,:name,'SELECT,INSERT,UPDATE,DELETE')"),{'role':role,'name':name}).scalar_one()
        assert conn.scalar(select(m.profiles.c.role).where(m.profiles.c.id=="old-user"))=="usher_entry"
        assert conn.scalar(select(legacy.c.data))==state
    with pytest.raises(RuntimeError,match="Unsafe downgrade"):
        with engine.begin() as conn:
            cfg.attributes["connection"]=conn
            command.downgrade(cfg,"base")
    assert put(c,'attendance',[]).status_code == 200
    assert c.get('/state').json()['version'] == 20
    assert c.get('/state').json()['data']['activityLog'][0]['actorId'] == 'admin'
    app.state.engine.dispose()
    engine.dispose()
