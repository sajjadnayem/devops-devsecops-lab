"""Database connection and the ledger tables."""

import uuid
from collections.abc import Iterator
from datetime import datetime
from functools import lru_cache

from sqlalchemy import (
    URL,
    BigInteger,
    DateTime,
    Engine,
    ForeignKey,
    String,
    UniqueConstraint,
    create_engine,
    func,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from app.config import database_settings


class Base(DeclarativeBase):
    pass


class Account(Base):
    """A customer's wallet, or one of the store's own accounts (kind "system")."""

    __tablename__ = "accounts"
    __table_args__ = (UniqueConstraint("kind", "owner"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    kind: Mapped[str] = mapped_column(String(10))
    owner: Mapped[str] = mapped_column(String(255))


class Transfer(Base):
    """One movement of money. Its entries always add up to zero."""

    __tablename__ = "transfers"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    kind: Mapped[str] = mapped_column(String(10))
    idempotency_key: Mapped[str] = mapped_column(String(600), unique=True)
    customer_account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id"), index=True)
    amount: Mapped[int] = mapped_column(BigInteger)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Entry(Base):
    """One side of a transfer. Negative leaves the account, positive enters it."""

    __tablename__ = "entries"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    transfer_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("transfers.id"), index=True)
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id"), index=True)
    amount: Mapped[int] = mapped_column(BigInteger)


@lru_cache
def engine() -> Engine:
    settings = database_settings()
    host, _, port = settings.endpoint.partition(":")
    url = URL.create(
        "postgresql+psycopg",
        username=settings.user,
        password=settings.password.get_secret_value(),
        host=host,
        port=int(port or 5432),
        database=settings.name,
    )
    return create_engine(
        url,
        pool_size=5,
        max_overflow=0,
        # Fail in seconds instead of making customers wait
        pool_timeout=3,
        connect_args={"connect_timeout": 3},
        # Replace connections that died while the database was away
        pool_pre_ping=True,
    )


def session() -> Iterator[Session]:
    with Session(engine()) as db:
        yield db
