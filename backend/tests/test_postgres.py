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
    legacy_database(url,state)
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
    assert put(c,'attendance',[]).status_code == 200
    assert c.get('/state').json()['version'] == 20
    assert c.get('/state').json()['data']['activityLog'][0]['actorId'] == 'admin'
    app.state.engine.dispose()
    engine.dispose()
