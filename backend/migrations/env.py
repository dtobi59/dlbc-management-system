from alembic import context
from app.core.database import make_engine
from app.core.config import database_url
from app.core.models import metadata

config = context.config


def include_object(obj, name, kind, reflected, compare_to):
    # Never autogenerate drops of unrelated Supabase tables or the recovery copy.
    if kind == 'table' and reflected and name not in metadata.tables:
        return False
    return True


def run(connection):
    context.configure(connection=connection, target_metadata=metadata, include_object=include_object)
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    raise RuntimeError('This data migration requires a live connection')
else:
    connection = config.attributes.get('connection')
    if connection is not None:
        run(connection)
    else:
        engine = make_engine(database_url())
        with engine.begin() as connection:
            run(connection)
        engine.dispose()
