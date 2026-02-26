"""expand recurrence types

Revision ID: 20260225_0002
Revises: 20260225_0001
Create Date: 2026-02-25 12:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20260225_0002"
down_revision: Union[str, None] = "20260225_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


new_recurrence = sa.Enum(
    "none",
    "monthly",
    "quarterly",
    "semi_annual",
    "yearly",
    name="recurrencetype",
)

old_recurrence = sa.Enum("none", "monthly", "yearly", name="recurrencetype")


def upgrade() -> None:
    with op.batch_alter_table("transactions", recreate="always") as batch_op:
        batch_op.alter_column(
            "recurrence",
            existing_type=old_recurrence,
            type_=new_recurrence,
            existing_nullable=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("transactions", recreate="always") as batch_op:
        batch_op.alter_column(
            "recurrence",
            existing_type=new_recurrence,
            type_=old_recurrence,
            existing_nullable=False,
        )
