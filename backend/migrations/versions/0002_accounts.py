"""Preserve existing profiles and require password setup for new invitations."""
import sqlalchemy as sa
from alembic import op

revision = "0002_accounts"
down_revision = "0001_relational"


def upgrade():
    for column in (
        sa.Column("permissions", sa.JSON, nullable=False, server_default="[]"),
        sa.Column("active", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("pending", sa.Boolean, nullable=False, server_default=sa.false()),
    ):
        op.add_column("dlbc_profiles", column)


def downgrade():
    raise RuntimeError("Restore a backup to avoid silently reactivating disabled users")
