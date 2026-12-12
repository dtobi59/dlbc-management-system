from app.core.models import audit
from app.modules.portal.relational import wire
from sqlalchemy import select, update
from app.core.models import revision
from app.modules.portal.relational import read_state, replace, append_audit


def load(conn, lock=False, role=None):
    # A shared lock on PostgreSQL prevents a read spanning two committed versions.
    query = select(revision).where(revision.c.id == 1).with_for_update(read=not lock)
    row = conn.execute(query).mappings().one()
    return {"version": row["version"], "data": read_state(conn, role)}


def save(conn, previous_version, state, module, events):
    result = conn.execute(
        update(revision)
        .where(revision.c.id == 1, revision.c.version == previous_version)
        .values(version=previous_version + 1)
    ).rowcount
    if result == 1:
        replace(conn, module, state[module])
        append_audit(conn, events)
    return result


def audit_page(conn, limit, offset):
    query = select(audit).order_by(audit.c.position.desc()).limit(limit).offset(offset)
    return [wire(dict(row)) for row in conn.execute(query).mappings()]


def check_ready(conn):
    conn.execute(select(revision.c.version).where(revision.c.id == 1)).scalar_one()
