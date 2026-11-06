"""Store hashed, expiring password-reset tokens."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003_password_reset_tokens"
down_revision: str | None = "0002_revocable_sessions"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "password_reset_tokens",
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("expires_at_epoch", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("token_hash"),
    )
    op.create_index(
        "ix_password_reset_user_expiry",
        "password_reset_tokens",
        ["user_id", "expires_at_epoch"],
    )


def downgrade() -> None:
    op.drop_index("ix_password_reset_user_expiry", table_name="password_reset_tokens")
    op.drop_table("password_reset_tokens")
