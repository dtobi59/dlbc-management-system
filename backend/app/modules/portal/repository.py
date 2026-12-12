from sqlalchemy import select, update
from app.core.models import revision
from app.modules.portal.relational import read_state, replace, append_audit


def load(conn, lock=False):
    # A shared lock on PostgreSQL prevents a read spanning two committed versions.
    query = select(revision).where(revision.c.id == 1).with_for_update(read=not lock)
    row = conn.execute(query).mappings().one()
    return {'version':row['version'], 'data':read_state(conn)}


def save(conn, previous_version, state, module, events):
    result = conn.execute(update(revision).where(revision.c.id == 1, revision.c.version == previous_version)
                          .values(version=previous_version+1)).rowcount
    if result == 1:
        replace(conn,module,state[module])
        append_audit(conn,events)
    return result
