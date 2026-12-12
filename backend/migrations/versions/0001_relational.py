"""Introduce relational storage and import the legacy V2 portal state.

The old table is retained for recovery; it is not read by the application.
"""
from alembic import op
from sqlalchemy import MetaData, Table, inspect, select, insert, text
from migrations.snapshots.v0001.models import metadata
from migrations.snapshots.v0001.relational import replace, append_audit, read_state
from migrations.snapshots.v0001.constants import DEFAULT, MODULES

revision = '0001_relational'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()
    legacy = inspect(conn).has_table('dlbc_portal_state')
    data, version = DEFAULT, 0
    if legacy:
        old = Table('dlbc_portal_state',MetaData(),autoload_with=conn)
        query = select(old).where(old.c.id == 1).with_for_update()
        row = conn.execute(query).mappings().one()
        data, version = row['data'],row['version']
    metadata.create_all(conn)
    from migrations.snapshots.v0001.models import revision as version_table
    conn.execute(insert(version_table).values(id=1,version=version))
    for module in MODULES:
        replace(conn,module,data[module])
    append_audit(conn,data['activityLog'])
    if legacy and read_state(conn) != data:
        raise RuntimeError('Legacy data does not round-trip exactly; migration aborted. Review the source data before retrying.')
    if conn.dialect.name == 'postgresql':
        for table in [*metadata.tables, 'alembic_version'] + (['dlbc_portal_state'] if legacy else []):
            conn.execute(text(f'ALTER TABLE {table} ENABLE ROW LEVEL SECURITY'))
            conn.execute(text(f'REVOKE ALL ON TABLE {table} FROM PUBLIC, anon, authenticated'))


def downgrade():
    raise RuntimeError('Unsafe downgrade: restore a pre-migration backup instead')
