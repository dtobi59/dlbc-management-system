"""Keep historical references but only offer approved locations for new records."""
import sqlalchemy as sa
from alembic import op

revision = "0004_locations"
down_revision = "0003_worker_login"


def upgrade():
    op.add_column("dlbc_locations", sa.Column("approved", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.execute("""INSERT INTO dlbc_locations (name, approved)
                  VALUES ('Warsaw', true), ('Gliwice', true)
                  ON CONFLICT (name) DO UPDATE SET approved = true""")


def downgrade():
    op.drop_column("dlbc_locations", "approved")
