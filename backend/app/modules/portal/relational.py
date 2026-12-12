"""Translate the legacy frontend wire format to and from relational rows.

The global revision lock is retained for compatibility with the bulk-write API.
Only the changed domain is rewritten; audit events are appended separately.
"""
from datetime import date
from sqlalchemy import select, insert, delete, update, func
from app.core import models as m


def rows(conn, table, *where):
    q = select(table).where(*where)
    if 'position' in table.c:
        q = q.order_by(table.c.position)
    return [dict(row) for row in conn.execute(q).mappings()]


def wire(row, *omit):
    return {k: v.isoformat() if isinstance(v, date) else v for k,v in row.items()
            if k not in ('position', *omit) and v is not None}


def put(conn, table, row, position=None, *, extra=(), **fixed):
    unknown = set(row) - set(table.c.keys()) - set(extra)
    if unknown:
        raise ValueError(f'Unsupported fields for {table.name}: {", ".join(sorted(unknown))}')
    values = {k:v for k,v in row.items() if k in table.c and k not in ('position',)}
    values.update(fixed)
    if position is not None:
        values['position'] = position
    for k,v in list(values.items()):
        if isinstance(table.c[k].type, m.Date) and v is not None:
            values[k] = date.fromisoformat(v)
        elif isinstance(table.c[k].type, m.Text) and v is not None and not isinstance(v,str):
            raise ValueError(f'{k} must be a string')
    conn.execute(insert(table).values(**values))


def reference(conn, table, name):
    if name is None:
        return
    if not isinstance(name,str):
        raise ValueError('Reference name must be a string')
    if conn.execute(select(table.c.name).where(table.c.name == name)).first() is None:
        conn.execute(insert(table).values(name=name))


def references(conn, row):
    if 'location' in row:
        reference(conn,m.locations,row['location'])
    if 'serviceType' in row:
        reference(conn,m.service_types,row['serviceType'])


def replace(conn, module, value):
    if module == 'people':
        conn.execute(delete(m.person_units)); conn.execute(delete(m.people))
        for i,p in enumerate(value):
            references(conn,p)
            put(conn,m.people,p,i,extra=('units',))
            for j,u in enumerate(p['units']):
                reference(conn,m.units,u)
                put(conn,m.person_units,{},j,person_id=p['id'],unit=u)
    elif module == 'weeklyServices':
        conn.execute(delete(m.weekly_services))
        for i,r in enumerate(value):
            reference(conn,m.service_types,r['name']); put(conn,m.weekly_services,r,i)
    elif module == 'attendance':
        conn.execute(delete(m.offerings)); conn.execute(delete(m.attendance))
        for i,r in enumerate(value):
            references(conn,r)
            put(conn,m.attendance,r,i,extra=('offeringPln','period','adults','youths','children','visitors'))
            put(conn,m.offerings,{},attendance_id=r['id'],amount_pln=r['offeringPln'])
    elif module == 'newcomers':
        conn.execute(delete(m.newcomers))
        for i,r in enumerate(value):
            references(conn,r); put(conn,m.newcomers,r,i)
    elif module == 'rosters':
        conn.execute(delete(m.assignments)); conn.execute(delete(m.rosters))
        for i,r in enumerate(value):
            references(conn,r); put(conn,m.rosters,r,i,extra=('assignments',))
            for j,a in enumerate(r['assignments']):
                put(conn,m.assignments,a,j,roster_id=r['id'])
    elif module == 'plansByYear':
        for t in (m.activities,m.notices,m.quarters,m.plans):
            conn.execute(delete(t))
        for i,(year,p) in enumerate(value.items()):
            put(conn,m.plans,p,i,extra=('quarters','noticeBoard'),year=year)
            for j,(label,q) in enumerate(p['quarters'].items()):
                put(conn,m.quarters,q,j,extra=('activities',),year=year,label=label)
                for k,a in enumerate(q['activities']):
                    put(conn,m.activities,a,k,year=year,quarter=label)
            for j,n in enumerate(p['noticeBoard']):
                put(conn,m.notices,n,j,year=year)
    elif module == 'faPolicy':
        conn.execute(delete(m.restrictions)); conn.execute(delete(m.policy))
        put(conn,m.policy,{},id=1,can_edit=value['canEdit'])
        for key,restricted in value['restrictedModules'].items():
            put(conn,m.restrictions,{},module=key,restricted=restricted)
    else:
        raise ValueError('Unknown module')


def append_audit(conn, events):
    # Positions grow monotonically; frontend receives newest first.
    maximum = conn.execute(select(func.max(m.audit.c.position))).scalar()
    position = -1 if maximum is None else maximum
    for event in reversed(events):
        position += 1
        put(conn,m.audit,event,position)


def read_state(conn):
    data = {}
    links = {}
    for r in rows(conn,m.person_units):
        links.setdefault(r['person_id'],[]).append(r['unit'])
    data['people'] = [{**wire(r),'units':links.get(r['id'],[])} for r in rows(conn,m.people)]
    data['weeklyServices'] = [wire(r) for r in rows(conn,m.weekly_services)]
    amounts = {r['attendance_id']:float(r['amount_pln']) for r in rows(conn,m.offerings)}
    data['attendance'] = []
    for r in rows(conn,m.attendance):
        result = wire(r)
        for i,key in enumerate(('adults','youths','children','visitors')):
            result[key] = r[m.counts[2*i]] + r[m.counts[2*i+1]]
        d = r['date']; result['period'] = f'{d.year}-Q{(d.month-1)//3+1}'
        result['offeringPln'] = amounts[r['id']]
        data['attendance'].append(result)
    data['newcomers'] = [wire(r) for r in rows(conn,m.newcomers)]
    slots = {}
    for r in rows(conn,m.assignments):
        slots.setdefault(r['roster_id'],[]).append(wire(r,'roster_id'))
    data['rosters'] = [{**wire(r),'assignments':slots.get(r['id'],[])} for r in rows(conn,m.rosters)]
    data['plansByYear'] = {r['year']:{**wire(r,'year'),'quarters':{},'noticeBoard':[]} for r in rows(conn,m.plans)}
    for r in rows(conn,m.quarters):
        data['plansByYear'][r['year']]['quarters'][r['label']] = {**wire(r,'year','label'),'activities':[]}
    for r in rows(conn,m.activities):
        data['plansByYear'][r['year']]['quarters'][r['quarter']]['activities'].append(wire(r,'year','quarter'))
    for r in rows(conn,m.notices):
        data['plansByYear'][r['year']]['noticeBoard'].append(wire(r,'year'))
    data['faPolicy'] = {'canEdit':rows(conn,m.policy)[0]['can_edit'],
                        'restrictedModules':{r['module']:r['restricted'] for r in rows(conn,m.restrictions)}}
    data['activityLog'] = [wire(r) for r in reversed(rows(conn,m.audit))]
    return data
