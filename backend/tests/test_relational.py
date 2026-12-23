import copy
from decimal import Decimal
from sqlalchemy import (MetaData, Table, Column, Integer, String, JSON, inspect,
                        select, insert, func)
from sqlalchemy.exc import IntegrityError
from fastapi.testclient import TestClient
import pytest
from app import create_app, DEFAULT
from app.core import models as m
from app.core.database import make_engine
from app.modules.portal.repository import load


def session(url):
    app = create_app(url)
    app.dependency_overrides[app.state.identity] = lambda: {'id':'admin','name':'Administrator','role':'head_pastor'}
    return app, TestClient(app)


def put(c, module, value):
    version = c.get('/state').json()['version']
    return c.put('/modules/' + module, json={'version':version,'value':value})


def sample_attendance():
    return {'id':'a1','date':'2026-12-06','location':'Warsaw','serviceType':'Sunday',
            **{k:1 for k in m.counts}, 'recordedBy':'Administrator',
            'adults':2,'youths':2,'children':2,'visitors':2,'period':'2026-Q4','offeringPln':10.25}


def legacy_database(url, state):
    engine = make_engine(url)
    metadata = MetaData()
    old = Table('dlbc_portal_state', metadata, Column('id',Integer,primary_key=True),
                Column('version',Integer,nullable=False), Column('data',JSON,nullable=False))
    profiles = Table('dlbc_profiles',metadata,Column('id',String,primary_key=True),
                     Column('name',String,nullable=False),Column('role',String,nullable=False))
    with engine.begin() as conn:
        metadata.create_all(conn)
        conn.execute(insert(old).values(id=1,version=19,data=state))
        conn.execute(insert(profiles).values(id='old-user',name='Existing User',role='usher_entry'))
    engine.dispose()


def test_fresh_schema_and_revision(tmp_path):
    app,c = session('sqlite:///'+str(tmp_path/'fresh.db'))
    names = inspect(app.state.engine).get_table_names()
    assert set(m.metadata.tables).issubset(names)
    assert 'dlbc_portal_state' not in names
    assert c.get('/state').json()['data'] == DEFAULT
    assert c.get('/state').json()['version'] == 0


def test_legacy_migration_preserves_data_and_profiles(tmp_path):
    url = 'sqlite:///'+str(tmp_path/'legacy.db')
    state = copy.deepcopy(DEFAULT)
    state['people'] = [{'id':'p1','category':'Worker','fullName':'Example','location':'Warsaw','units':['Choir','Media']}]
    state['attendance'] = [sample_attendance()]
    state['newcomers'] = [{'id':'n1','fullName':'Example','visitDate':'2026-12-06','status':'First-Timer','archived':False,'location':''}]
    state['rosters'] = [{'id':'r1','date':'2026-12-06','location':'Warsaw','serviceType':'Sunday','assignments':[{'time':'09:30','slot':'Prayer','worker':'Example'}]}]
    state['plansByYear'] = {'2026':{'theme':'Theme','quarters':{'Custom':{'team':'Team','activities':[{'id':'x','activity':'Visit','executionStatus':'executed','date':'December 1–7'}]}},'noticeBoard':[{'id':'n','title':'Notice'}]}}
    state['activityLog'] = [{'id':'log1','timestamp':'2026-12-06T10:00:00Z','actorName':'Existing User','actorRole':'usher_entry','actorRoleLabel':'Usher','action':'Created','moduleName':'attendance','targetLabel':'attendance','details':'Module updated'}]
    legacy_database(url,state)
    app,c = session(url)
    result = c.get('/state').json()
    assert result['data'] == state and result['version'] == 19
    with app.state.engine.connect() as conn:
        assert conn.execute(select(m.profiles.c.role).where(m.profiles.c.id=='old-user')).scalar_one() == 'usher_entry'
        assert conn.execute(select(m.offerings.c.amount_pln)).scalar_one() == Decimal('10.25')
        assert conn.execute(select(func.count()).select_from(m.person_units)).scalar_one() == 2
        assert conn.execute(select(func.count()).select_from(m.activities)).scalar_one() == 1
    assert put(c,'attendance',[]).status_code == 200
    app.state.engine.dispose()
    app,c = session(url)
    result = c.get('/state').json()
    assert result['version'] == 20 and result['data']['attendance'] == []
    assert result['data']['activityLog'][0]['actorId'] == 'admin'
    assert result['data']['activityLog'][1] == state['activityLog'][0]


def test_failed_migration_rolls_back(tmp_path):
    url = 'sqlite:///'+str(tmp_path/'badlegacy.db')
    state = copy.deepcopy(DEFAULT)
    state['people'] = [{'id':'p','fullName':'Example','category':'Worker','units':[],'unmappedField':'Do not lose this'}]
    legacy_database(url,state)
    with pytest.raises(ValueError,match='Unsupported fields'):
        create_app(url)
    engine = make_engine(url)
    assert 'dlbc_revision' not in inspect(engine).get_table_names()
    old = Table('dlbc_portal_state',MetaData(),autoload_with=engine)
    with engine.connect() as conn:
        assert conn.execute(select(old.c.data)).scalar_one() == state


def test_foreign_keys_and_rollback(tmp_path):
    app,c = session('sqlite:///'+str(tmp_path/'fk.db'))
    with pytest.raises(IntegrityError):
        with app.state.engine.begin() as conn:
            conn.execute(insert(m.offerings).values(attendance_id='missing',amount_pln=10))
    assert put(c,'attendance',[sample_attendance()]).status_code == 200
    before = c.get('/state').json()
    invalid = {**sample_attendance(),'unknown':'invalid'}
    assert put(c,'attendance',[invalid]).status_code == 422
    assert c.get('/state').json() == before
    with app.state.engine.begin() as conn:
        assert conn.execute(select(m.offerings.c.amount_pln)).scalar_one() == Decimal('10.25')


def test_nested_order_and_cascade(tmp_path):
    app,c = session('sqlite:///'+str(tmp_path/'order.db'))
    from test_portal import seed_directory
    seed_directory(c,[dict(id=name, fullName=name, category='Worker', units=[]) for name in ('A','B')])
    roster = {'id':'r1','date':'2026-12-06','location':'Warsaw','serviceType':'Sunday','assignments':[
        {'time':'10:00','slot':'Message','worker':'B'}, {'time':'09:00','slot':'Prayer','worker':'A'}]}
    assert put(c,'rosters',[roster]).json()['data']['rosters'] == [roster]
    person = {'id':'A','fullName':'Example','category':'Worker','units':['Media','Choir','Media']}
    assert put(c,'people',[person]).json()['data']['people'] == [person]
    assert put(c,'people',[]).status_code == 200
    assert put(c,'rosters',[]).status_code == 200
    with app.state.engine.connect() as conn:
        assert conn.execute(select(func.count()).select_from(m.person_units)).scalar_one() == 0
        assert conn.execute(select(func.count()).select_from(m.assignments)).scalar_one() == 0


def test_database_checks_attendance_and_offering(tmp_path):
    app,c = session('sqlite:///'+str(tmp_path/'checks.db'))
    assert put(c,'attendance',[sample_attendance()]).status_code == 200
    from sqlalchemy import update
    for table,values in ((m.attendance,{'adultMale':-1}),(m.offerings,{'amount_pln':-1})):
        with pytest.raises(IntegrityError):
            with app.state.engine.begin() as conn:
                conn.execute(update(table).values(**values))
    assert put(c,'attendance',[{**sample_attendance(),'adultMale':2**64}]).status_code == 422
