"""Database connection and the users table."""

import uuid
from collections.abc import Iterator
from datetime import datetime
from functools import lru_cache

from sqlalchemy import URL, DateTime, Engine, String, create_engine, func
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from app.config import database_settings


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="customer")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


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
