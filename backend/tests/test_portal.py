import copy
import pytest
from fastapi.testclient import TestClient
from app import create_app, DEFAULT

@pytest.fixture
def client(tmp_path):
    app=create_app('sqlite:///'+str(tmp_path/'test.db'))
    actor={'id':'test','name':'Test Worker','role':'head_pastor'}
    app.dependency_overrides[app.state.identity]=lambda:actor.copy()
    return TestClient(app),actor

def write(c,module,value,version=None):
    if version is None: version=c.get('/state').json()['version']
    return c.put('/modules/'+module,json={'version':version,'value':value})

def attendance(**kw):
    return dict(id='a1',date='2026-12-06',location='Warsaw',serviceType='Sunday',adultMale=10,adultFemale=12,offeringPln=30,recordedBy='forged',**kw)

def plan():
    return {'2026':{'theme':'Theme','noticeBoard':[],'quarters':{'Q1':{'team':'Team','activities':[{'id':'x','activity':'Visit','executionStatus':'not_executed'}]}}}}

def test_health(client):
    c,_=client; assert c.get('/health').json()=={'status':'healthy'}

def test_attendance_totals_and_identity(client):
    c,_=client; r=write(c,'attendance',[attendance()]); assert r.status_code==200
    row=r.json()['data']['attendance'][0]; assert row['adults']==22 and row['period']=='2026-Q4' and row['recordedBy']=='Test Worker'

@pytest.mark.parametrize('field,value',[('adultMale',-1),('adultMale',1.5),('adultMale',True),('date','bad'),('offeringPln',-1),('offeringPln',1.123)])
def test_invalid_attendance(client,field,value):
    c,_=client; row=attendance(); row[field]=value; assert write(c,'attendance',[row]).status_code==422

def test_duplicate_attendance(client):
    c,_=client; a=attendance(); b={**a,'id':'a2'}; assert write(c,'attendance',[a,b]).status_code==409

def test_usher_create_and_no_offering(client):
    c,a=client; a['role']='usher_entry'; r=write(c,'attendance',[attendance()]); assert r.status_code==200
    assert r.json()['data']['attendance'][0]['offeringPln']==0
    a['role']='head_pastor'; assert c.get('/state').json()['data']['attendance'][0]['offeringPln']==0

def test_usher_cannot_edit_or_delete(client):
    c,a=client; write(c,'attendance',[attendance()]); a['role']='usher_entry'; rows=c.get('/state').json()['data']['attendance']; rows[0]['adultMale']=99
    assert write(c,'attendance',rows).status_code==403; assert write(c,'attendance',[]).status_code==403

def test_public_redaction_and_write(client):
    c,a=client; write(c,'attendance',[attendance()]); a['role']='public_member'; s=c.get('/state').json()['data']; assert s['attendance']==[] and s['people']==[] and s['activityLog']==[] and s['newcomers']==[]
    assert write(c,'attendance',[attendance()]).status_code==403

def test_fa_execution_only(client):
    c,a=client; assert write(c,'plansByYear',plan()).status_code==200; a['role']='full_access'; p=plan(); p['2026']['quarters']['Q1']['activities'][0]['executionStatus']='executed'; assert write(c,'plansByYear',p).status_code==200
    p['2026']['theme']='Changed'; assert write(c,'plansByYear',p).status_code==403

def test_fa_policy(client):
    c,a=client; p=copy.deepcopy(DEFAULT['faPolicy']); p['canEdit']=True; assert write(c,'faPolicy',p).status_code==200; a['role']='full_access'; assert write(c,'faPolicy',p).status_code==403
    assert write(c,'attendance',[attendance()]).status_code==200; assert write(c,'people',[]).status_code==403

def test_offering_preserved_when_restricted(client):
    c,a=client; write(c,'attendance',[attendance()]); p=copy.deepcopy(DEFAULT['faPolicy']); p['canEdit']=True; p['restrictedModules']['offerings']=True; write(c,'faPolicy',p); a['role']='full_access'; rows=c.get('/state').json()['data']['attendance']; assert rows[0]['offeringPln']==0; rows[0]['adultMale']=20; assert write(c,'attendance',rows).status_code==200; a['role']='head_pastor'; assert c.get('/state').json()['data']['attendance'][0]['offeringPln']==30

def test_newcomer_lifecycle(client):
    c,a=client; n={'id':'n1','fullName':'Example','visitDate':'2026-12-06','status':'First-Timer','archived':False}; a['role']='usher_entry'; assert write(c,'newcomers',[n]).status_code==200; n['archived']=True; assert write(c,'newcomers',[n]).status_code==403; a['role']='head_pastor'; assert write(c,'newcomers',[n]).status_code==200; n['archived']=False; assert write(c,'newcomers',[n]).status_code==200; assert write(c,'newcomers',[]).status_code==200

def test_directory_category(client):
    c,_=client; p={'id':'p1','fullName':'Example','category':'Member','units':[],'accessRole':'head_pastor'}; r=write(c,'people',[p]); assert r.status_code==200 and r.json()['data']['people'][0]['accessRole']=='member'

def seed_directory(c, people):
    # Reproduce directory rows created before worker login provisioning.
    from app.modules.portal.relational import replace
    with c.app.state.engine.begin() as conn:
        replace(conn, "people", people)


def test_roster_crud(client):
    seed_directory(client[0], [dict(id='w', category='Worker', fullName='Example', units=[])])
    c,_=client; r={'id':'r1','date':'2026-12-06','location':'Warsaw','serviceType':'Sunday','assignments':[{'time':'09:30','slot':'Prayer','worker':'Example'}]}; assert write(c,'rosters',[r]).status_code==200; r['assignments'][0]['slot']='Opening'; assert write(c,'rosters',[r]).status_code==200; assert write(c,'rosters',[]).status_code==200

def test_service_schedule(client):
    c,_=client; assert write(c,'weeklyServices',[{'id':'x','name':'Sunday','schedule':'10:00'}]).status_code==200

def test_concurrency_and_audit(client):
    c,_=client; assert write(c,'attendance',[attendance()],0).status_code==200; assert write(c,'attendance',[],0).status_code==409; log=c.get('/state').json()['data']['activityLog']; assert len(log)==1 and log[0]['actorName']=='Test Worker'

def test_real_public_and_bad_header(tmp_path):
    c=TestClient(create_app('sqlite:///'+str(tmp_path/'real.db'))); assert c.get('/state').json()['actor']['role']=='public_member'; assert c.get('/state',headers={'Authorization':'invalid'}).status_code==401

def test_usher_append_preserves_existing_offering(client):
    c, actor = client
    assert write(c, 'attendance', [attendance()]).status_code == 200
    actor['role'] = 'usher_entry'
    rows = c.get('/state').json()['data']['attendance']
    second = {**attendance(), 'id': 'a2', 'date': '2026-12-13'}
    assert write(c, 'attendance', rows + [second]).status_code == 200
    actor['role'] = 'head_pastor'
    assert [r['offeringPln'] for r in c.get('/state').json()['data']['attendance']] == [30, 0]


def test_unknown_module(client):
    c, _ = client
    assert write(c, 'unknown', []).status_code == 404


def test_invalid_policy(client):
    c, _ = client
    assert write(c, 'faPolicy', {'canEdit': True}).status_code == 422


def test_duplicate_record_ids(client):
    c, _ = client
    assert write(c, 'attendance', [attendance(), attendance()]).status_code == 422


def test_directory_contacts_redacted(client):
    c, actor = client
    person = {'id': 'p1', 'fullName': 'Example', 'category': 'Member', 'units': [], 'phone': 'example', 'address': 'example'}
    assert write(c, 'people', [person]).status_code == 200
    actor['role'] = 'full_access'
    row = c.get('/state').json()['data']['people'][0]
    assert row['phone'] == row['address'] == ''

def test_roster_workers(client):
    c, _ = client
    people = [dict(id=kind, fullName=name, category=kind, units=[])
              for kind, name in [('Worker', 'Minister'), ('Member', 'Member only')]]
    seed_directory(c, people)
    slot = dict(time='09:00', slot='Message', worker='Minister')
    roster = dict(id='service', date='2026-12-06', location='Warsaw',
                  serviceType='Sunday', assignments=[slot])
    assert write(c, 'rosters', [roster]).status_code == 200
    for name in ('Member only', 'Unknown'):
        assert write(c, 'rosters', [dict(roster, assignments=[dict(slot, worker=name)])]).status_code == 422
    assert write(c, 'people', []).status_code == 200
    assert write(c, 'rosters', [roster, dict(roster, id='copy')]).status_code == 422
    assert write(c, 'rosters', [dict(roster, assignments=[slot, slot])]).status_code == 422
    assert write(c, 'rosters', [dict(roster, assignments=[slot, dict(slot, worker='Unassigned')])]).status_code == 200


def test_approved_locations(client):
    c, actor = client
    assert c.get('/state').json()['locations'] == ['Warsaw', 'Gliwice']
    for role in ['full_access','usher_entry','public_member']:
        actor['role'] = role
        assert c.post('/locations', json={'name':'Krakow'}).status_code == 403
    actor['role'] = 'head_pastor'
    assert write(c,'attendance',[dict(attendance(), location='Krakow')]).status_code == 422
    assert c.post('/locations', json={'name':'  '}).status_code == 422
    assert c.post('/locations', json={'name':'  Krakow '}).status_code == 201
    assert c.post('/locations', json={'name':'kRaKoW'}).status_code == 409
    assert c.get('/audit').json()['items'][0]['targetLabel']=='Krakow'
    assert write(c,'attendance',[dict(attendance(), location='Krakow')]).json()['locations']==['Warsaw','Gliwice','Krakow']
    actor['role']='public_member'
    assert c.get('/state').json()['locations']==['Warsaw','Gliwice','Krakow']


def test_historical_location(client):
    c, _ = client
    old=dict(id='old', fullName='Example', category='Worker', location='Old place', units=[])
    seed_directory(c,[old])
    assert 'Old place' not in c.get('/state').json()['locations']
    assert write(c,'people',[dict(old,phone='123')]).status_code==200
    assert write(c,'people',[dict(old,location='Other place')]).status_code==422
    assert c.post('/locations',json={'name':'Old place'}).status_code==201
