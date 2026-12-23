"""Allow existing directory rows to be linked explicitly to login profiles."""
from alembic import op
import sqlalchemy as sa

revision = "0003_worker_login"
down_revision = "0002_accounts"


def upgrade():
    # SQLite cannot alter an existing foreign key without rebuilding dependent tables.
    op.add_column("dlbc_people", sa.Column("email", sa.Text()))
    op.add_column("dlbc_people", sa.Column("profileId", sa.Text()))
    for key in ("email", "profileId"):
        op.create_index("uq_worker_" + key, "dlbc_people", [key], unique=True)
    if op.get_bind().dialect.name == "postgresql":
        op.create_foreign_key("fk_worker_profile", "dlbc_people", "dlbc_profiles", ["profileId"], ["id"])


def downgrade():
    raise RuntimeError("Restore a backup to preserve account links")
