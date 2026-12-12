import os
import copy
import threading
from datetime import datetime, date, timezone
from decimal import Decimal, InvalidOperation
from uuid import uuid4
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Depends, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from sqlalchemy.types import JSON
from sqlalchemy import MetaData, Table, Column, String, Integer, select, update, insert
from pydantic import BaseModel
from typing import Any

load_dotenv()
MODULES = {'people':'directory','weeklyServices':'plansAndNotices','attendance':'attendance','newcomers':'newcomers','plansByYear':'plansAndNotices','rosters':'rosters','faPolicy':'policy'}
COUNTS = ['adultMale','adultFemale','youthBoys','youthGirls','childrenBoys','childrenGirls','visitorMale','visitorFemale']
DEFAULT = dict(people=[], weeklyServices=[{'id':'ws1','name':'Sunday Worship Service','schedule':'09:30 AM – 12:00 PM'},{'id':'ws2','name':'Midweek Koinonia / Home Caring','schedule':'Wednesdays • 18:30'},{'id':'ws3','name':'Thursday Revival & Evangelism Training','schedule':'Thursdays • 18:30'}], attendance=[], newcomers=[], plansByYear={}, rosters=[], faPolicy={'canEdit':False,'restrictedModules':{'directory':True,'offerings':False,'rosters':False,'plansAndNotices':False,'attendance':False,'newcomers':False}}, activityLog=[])
metadata=MetaData()
portal=Table('dlbc_portal_state',metadata,Column('id',Integer,primary_key=True),Column('version',Integer,nullable=False),Column('data',JSON,nullable=False))
profiles=Table('dlbc_profiles',metadata,Column('id',String,primary_key=True),Column('name',String,nullable=False),Column('role',String,nullable=False))

def fail(code, message):
    raise HTTPException(code,message)

def create_app(database_url=None):
    url=database_url or os.environ['DATABASE_URL']
    engine=create_engine(url, pool_pre_ping=True, connect_args={'check_same_thread':False} if url.startswith('sqlite') else {})
    metadata.create_all(engine)
    with engine.begin() as conn:
        if conn.execute(select(portal.c.id)).first() is None:
            conn.execute(insert(portal).values(id=1,version=0,data=DEFAULT))
        if engine.dialect.name=='postgresql':
            for table in (portal,profiles):
                conn.execute(text(f'ALTER TABLE {table.name} ENABLE ROW LEVEL SECURITY'))
                conn.execute(text(f'REVOKE ALL ON {table.name} FROM anon, authenticated'))
    app=FastAPI(title='DLBC Operations API')
    app.add_middleware(CORSMiddleware,allow_origins=os.getenv('CORS_ORIGINS','http://localhost:5173').split(','),allow_methods=['GET','PUT'],allow_headers=['Authorization','Content-Type'])
    app.state.engine=engine
    lock=threading.Lock()
    def identity(authorization: str | None=Header(default=None)):
        if not authorization: return {'id':'public','name':'','role':'public_member'}
        if not authorization.startswith('Bearer '): fail(401,'Invalid authorization')
        try:
            r=httpx.get(os.environ['SUPABASE_URL'].rstrip('/')+'/auth/v1/user',headers={'apikey':os.environ['SUPABASE_ANON_KEY'],'Authorization':authorization},timeout=10)
        except (httpx.RequestError,KeyError): fail(503,'Authentication unavailable')
        if r.status_code!=200: fail(401,'Invalid session')
        with engine.connect() as conn:
            p=conn.execute(select(profiles).where(profiles.c.id==r.json()['id'])).mappings().first()
        if not p or p['role'] not in ('head_pastor','full_access','usher_entry','public_member'): fail(403,'Account not provisioned')
        return dict(p)
    app.state.identity=identity
    def editable(actor, state, module):
        return actor['role']=='head_pastor' or (actor['role']=='full_access' and state['faPolicy']['canEdit'] and not state['faPolicy']['restrictedModules'].get(module,False))
    def offering(actor,state):
        return actor['role']=='head_pastor' or (actor['role']=='full_access' and not state['faPolicy']['restrictedModules']['offerings'])
    def view(actor,state,version):
        role=actor['role']; result=copy.deepcopy(state)
        if role not in ('head_pastor','full_access'): result['people']=[]
        if role not in ('head_pastor','full_access','usher_entry'):
            result['attendance']=[]; result['newcomers']=[]
        if role=='full_access' and state['faPolicy']['restrictedModules']['directory']:
            result['people']=[{**p,'phone':'','address':'','emergencyName':'','emergencyPhone':''} for p in result['people']]
        if not offering(actor,state):
            for row in result['attendance']: row['offeringPln']=0
        if role!='head_pastor': result['activityLog']=[]
        return {'version':version,'data':result,'actor':actor}
    @app.get('/health')
    def health():
        with engine.connect() as conn: conn.execute(text('SELECT 1'))
        return {'status':'healthy'}
    @app.get('/state')
    def get_state(actor=Depends(identity)):
        with engine.connect() as conn: row=conn.execute(select(portal).where(portal.c.id==1)).mappings().one()
        return view(actor,row['data'],row['version'])
    @app.put('/modules/{module}')
    def write(module:str, payload:Change, actor=Depends(identity)):
        if module not in MODULES: fail(404,'Unknown module')
        with lock, engine.begin() as conn:
            row=conn.execute(select(portal).where(portal.c.id==1).with_for_update()).mappings().one()
            state=copy.deepcopy(row['data']); old=state[module]; new=copy.deepcopy(payload.value)
            if payload.version!=row['version']: fail(409,'Records changed; reload and retry')
            role=actor['role']; edit=editable(actor,state,MODULES[module]); action='Edited'
            if module=='faPolicy':
                if role!='head_pastor': fail(403,'Head Pastor only')
                if not isinstance(new,dict) or set(new)!=set(DEFAULT['faPolicy']) or type(new['canEdit']) is not bool or not isinstance(new['restrictedModules'],dict) or set(new['restrictedModules'])!=set(DEFAULT['faPolicy']['restrictedModules']) or any(type(v) is not bool for v in new['restrictedModules'].values()): fail(422,'Invalid policy')
                action='Permission Changed'
            elif module=='plansByYear':
                validate_plans(new)
                if not edit:
                    if role!='full_access' or strip_status(old)!=strip_status(new): fail(403,'Cannot edit plan')
                    action='Execution Status Changed'
            else:
                before=index(old); after=index(new)
                added=after.keys()-before.keys(); removed=before.keys()-after.keys()
                changed={k for k in before.keys() & after.keys() if before[k]!=after[k]}
                if module=='attendance' and not offering(actor,state):
                    for k,r in after.items(): r['offeringPln']=before.get(k,{}).get('offeringPln',0)
                    changed={k for k in before.keys() & after.keys() if before[k]!=after[k]}
                if not edit and not (role=='usher_entry' and module in ('attendance','newcomers') and not removed and not changed): fail(403,'Module write denied')
                for k,r in after.items():
                    validate_record(module,r)
                    if module=='attendance':
                        if k in added: r['recordedBy']=actor['name']
                        elif k in before: r['recordedBy']=before[k]['recordedBy']
                if module=='attendance':
                    keys=[(r['date'],r['location'].casefold(),r['serviceType'].casefold()) for r in new]
                    if len(keys)!=len(set(keys)): fail(409,'Duplicate attendance session')
                action='Created' if added and not removed and not changed else 'Deleted' if removed and not added and not changed else 'Edited'
            state[module]=new
            if old!=new:
                state['activityLog'].insert(0,{'id':str(uuid4()),'timestamp':datetime.now(timezone.utc).isoformat(),'actorName':actor['name'],'actorRole':role,'actorRoleLabel':role,'action':action,'moduleName':module,'targetLabel':module,'details':'Module updated by authenticated user'})
            version=row['version']+1
            result=conn.execute(update(portal).where(portal.c.id==1,portal.c.version==row['version']).values(version=version,data=state))
            if result.rowcount!=1: fail(409,'Concurrent update')
            return view(actor,state,version)
    return app

class Change(BaseModel):
    version:int
    value:Any

def index(rows):
    if not isinstance(rows,list): fail(422,'Expected list')
    out={}
    for r in rows:
        if not isinstance(r,dict) or not isinstance(r.get('id'),str) or not r['id'] or r['id'] in out: fail(422,'Unique record IDs required')
        out[r['id']]=r
    return out

def required(r,key):
    if not isinstance(r.get(key),str) or not r[key].strip(): fail(422,f'{key} required')

def valid_date(r,key):
    try: date.fromisoformat(r[key])
    except (ValueError,TypeError,KeyError): fail(422,f'Invalid {key}')

def validate_record(module,r):
    if module in ('people','newcomers'): required(r,'fullName')
    if module=='people':
        if r.get('category') not in ('Worker','Member'): fail(422,'Invalid category')
        if r.get('category')=='Member': r['accessRole']='member'
        if not isinstance(r.get('units'),list): fail(422,'Units must be a list')
    if module=='newcomers':
        valid_date(r,'visitDate')
        if type(r.get('archived')) is not bool: fail(422,'Invalid archive state')
        if r.get('status') not in ('First-Timer','Second Visit','Established'): fail(422,'Invalid newcomer status')
    if module in ('attendance','rosters'):
        valid_date(r,'date'); required(r,'location'); required(r,'serviceType')
    if module=='attendance':
        for k in COUNTS:
            v=r.get(k,0)
            if type(v) is not int or v<0: fail(422,'Attendance must be nonnegative integers')
            r[k]=v
        try:
            money=Decimal(str(r.get('offeringPln',0)))
            if not money.is_finite() or money<0 or money>Decimal('100000000') or money!=money.quantize(Decimal('.01')): raise ValueError()
        except (ValueError,InvalidOperation): fail(422,'Invalid offering')
        r['offeringPln']=float(money)
        for i,k in enumerate(('adults','youths','children','visitors')): r[k]=r[COUNTS[2*i]]+r[COUNTS[2*i+1]]
        d=date.fromisoformat(r['date']); r['period']=f'{d.year}-Q{(d.month-1)//3+1}'
    if module=='weeklyServices': required(r,'name'); required(r,'schedule')
    if module=='rosters':
        if not isinstance(r.get('assignments'),list): fail(422,'Assignments required')
        for a in r['assignments']:
            if not isinstance(a,dict): fail(422,'Invalid assignment')
            for k in ('time','slot','worker'): required(a,k)

def validate_plans(value):
    if not isinstance(value,dict): fail(422,'Invalid plans')
    for year,p in value.items():
        if not year.isdigit() or len(year)!=4 or not isinstance(p,dict) or not isinstance(p.get('quarters'),dict): fail(422,'Invalid year plan')
        for n in index(p.get('noticeBoard')).values(): required(n,'title')
        for q in p['quarters'].values():
            if not isinstance(q,dict): fail(422,'Invalid quarter')
            for a in index(q.get('activities')).values():
                required(a,'activity')
                if a.get('executionStatus') not in ('executed','not_executed'): fail(422,'Invalid execution status')

def strip_status(value):
    v=copy.deepcopy(value)
    for p in v.values():
        for q in p['quarters'].values():
            for a in q['activities']: a.pop('executionStatus',None)
    return v
