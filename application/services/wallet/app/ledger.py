"""Moves money. Every transfer has two entries that add up to zero."""

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db import Account, Entry, Transfer

# The store's own accounts, created by the first migration
FUNDING = "funding"  # where simulated money comes from
SALES = "sales"  # where payments go


class NotEnoughMoney(Exception):
    pass


class KeyConflict(Exception):
    """The key was already used for something else, or the charge was refunded."""


class ChargeNotFound(Exception):
    pass


def customer_account(db: Session, customer_id: str, opening_credit: int) -> Account:
    """Finds or opens a wallet, and locks it until the transaction ends.

    The lock makes payments from one wallet happen one after another, so two
    of them cannot spend the same money.
    """
    opened = db.scalar(
        insert(Account)
        .values(kind="customer", owner=customer_id)
        .on_conflict_do_nothing()
        .returning(Account.id)
    )
    account = db.scalars(
        select(Account)
        .where(Account.kind == "customer", Account.owner == customer_id)
        .with_for_update()
    ).one()
    if opened and opening_credit:
        _post(db, "opening", f"opening:{account.id}", account, FUNDING, opening_credit)
    return account


def balance(db: Session, account: Account) -> int:
    total = select(func.coalesce(func.sum(Entry.amount), 0)).where(Entry.account_id == account.id)
    return int(db.scalar(total))


def top_up(db: Session, account: Account, amount: int, key: str) -> Transfer:
    key = f"top-up:{account.id}:{key}"
    return _find(db, key, account, amount) or _post(db, "top-up", key, account, FUNDING, amount)


def charge(db: Session, account: Account, amount: int, key: str) -> Transfer:
    earlier = _find(db, f"charge:{key}", account, amount)
    if earlier:
        if _by_key(db, f"refund:{key}"):
            raise KeyConflict
        return earlier
    if balance(db, account) < amount:
        raise NotEnoughMoney
    return _post(db, "charge", f"charge:{key}", account, SALES, -amount)


def refund(db: Session, account: Account, key: str) -> Transfer:
    charged = _by_key(db, f"charge:{key}")
    if charged is None or charged.customer_account_id != account.id:
        raise ChargeNotFound
    amount = -charged.amount
    return _find(db, f"refund:{key}", account, amount) or _post(
        db, "refund", f"refund:{key}", account, SALES, amount
    )


def _by_key(db: Session, key: str) -> Transfer | None:
    return db.scalar(select(Transfer).where(Transfer.idempotency_key == key))


def _find(db: Session, key: str, account: Account, amount: int) -> Transfer | None:
    """The earlier transfer with this key, if it is the same request."""
    earlier = _by_key(db, key)
    if earlier and (
        earlier.customer_account_id != account.id or abs(earlier.amount) != amount
    ):
        raise KeyConflict
    return earlier


def _post(
    db: Session, kind: str, key: str, customer: Account, system_owner: str, amount: int
) -> Transfer:
    """Positive amounts enter the customer's wallet, negative amounts leave it."""
    system = db.scalars(
        select(Account).where(Account.kind == "system", Account.owner == system_owner)
    ).one()
    transfer = Transfer(
        kind=kind, idempotency_key=key, customer_account_id=customer.id, amount=amount
    )
    db.add(transfer)
    db.flush()
    db.add_all(
        [
            Entry(transfer_id=transfer.id, account_id=customer.id, amount=amount),
            Entry(transfer_id=transfer.id, account_id=system.id, amount=-amount),
        ]
    )
    db.flush()
    return transfer
