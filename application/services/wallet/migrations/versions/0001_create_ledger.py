"""create ledger"""

import uuid

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    accounts = op.create_table(
        "accounts",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("kind", sa.String(10), nullable=False),
        sa.Column("owner", sa.String(255), nullable=False),
        sa.UniqueConstraint("kind", "owner"),
        sa.CheckConstraint("kind IN ('customer', 'system')", name="accounts_kind_check"),
    )
    op.create_table(
        "transfers",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("kind", sa.String(10), nullable=False),
        sa.Column("idempotency_key", sa.String(600), nullable=False, unique=True),
        sa.Column(
            "customer_account_id", sa.Uuid(), sa.ForeignKey("accounts.id"), nullable=False,
            index=True,
        ),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint("amount <> 0", name="transfers_amount_check"),
    )
    op.create_table(
        "entries",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column(
            "transfer_id", sa.Uuid(), sa.ForeignKey("transfers.id"), nullable=False, index=True
        ),
        sa.Column(
            "account_id", sa.Uuid(), sa.ForeignKey("accounts.id"), nullable=False, index=True
        ),
        sa.Column("amount", sa.BigInteger(), nullable=False),
    )
    op.bulk_insert(
        accounts,
        [
            {"id": uuid.uuid4(), "kind": "system", "owner": "funding"},
            {"id": uuid.uuid4(), "kind": "system", "owner": "sales"},
        ],
    )

    # The database itself refuses to change history. A mistake is corrected
    # with a new transfer, never by editing an old one.
    op.execute("""
        CREATE FUNCTION refuse_change() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            RAISE EXCEPTION 'the ledger is append-only';
        END $$
    """)
    for table in ("transfers", "entries"):
        op.execute(f"""
            CREATE TRIGGER {table}_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON {table}
            FOR EACH STATEMENT EXECUTE FUNCTION refuse_change()
        """)

    # Checked at commit, when both entries of a transfer exist
    op.execute("""
        CREATE FUNCTION check_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF (SELECT sum(amount) FROM entries WHERE transfer_id = NEW.transfer_id) <> 0 THEN
                RAISE EXCEPTION 'entries of a transfer must add up to zero';
            END IF;
            RETURN NULL;
        END $$
    """)
    op.execute("""
        CREATE CONSTRAINT TRIGGER entries_balanced AFTER INSERT ON entries
        DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_balanced()
    """)


def downgrade() -> None:
    op.drop_table("entries")
    op.drop_table("transfers")
    op.drop_table("accounts")
    op.execute("DROP FUNCTION check_balanced")
    op.execute("DROP FUNCTION refuse_change")
