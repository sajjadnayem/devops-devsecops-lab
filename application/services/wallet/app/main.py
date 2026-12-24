"""Wallet service: simulated money, kept in a double-entry ledger."""

import logging
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Annotated

from fastapi import Depends, FastAPI, Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.exc import TimeoutError as PoolTimeoutError
from sqlalchemy.orm import Session

from app import ledger
from app.auth import customer_id, service_only
from app.config import wallet_settings
from app.db import Account, Transfer, engine, session
from app.logs import RequestIdMiddleware

log = logging.getLogger("wallet")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # Read the settings now, so a mistake stops the service at startup
    engine()
    wallet_settings()
    yield
    engine().dispose()


app = FastAPI(title="wallet", lifespan=lifespan)
app.add_middleware(RequestIdMiddleware)

Database = Annotated[Session, Depends(session)]
Customer = Annotated[str, Depends(customer_id)]
Key = Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=255)]


class TopUp(BaseModel):
    amount: int = Field(ge=1, le=10_000)


class Charge(BaseModel):
    customer_id: str = Field(min_length=1, max_length=255)
    amount: int = Field(ge=1, le=1_000_000_000)


class Refund(BaseModel):
    customer_id: str = Field(min_length=1, max_length=255)


class Movement(BaseModel):
    id: uuid.UUID
    kind: str
    amount: int
    created_at: datetime


class Wallet(BaseModel):
    balance: int
    movements: list[Movement]


class Receipt(BaseModel):
    transfer_id: uuid.UUID
    balance: int


@app.exception_handler(OperationalError)
@app.exception_handler(PoolTimeoutError)
def database_unavailable(_: Request, error: Exception) -> JSONResponse:
    log.error("database unavailable: %s", error)
    return JSONResponse({"detail": "Service temporarily unavailable"}, status_code=503)


@app.exception_handler(ledger.NotEnoughMoney)
def not_enough_money(_: Request, __: Exception) -> JSONResponse:
    return JSONResponse({"detail": "Not enough money in the wallet"}, status_code=402)


@app.exception_handler(ledger.KeyConflict)
@app.exception_handler(IntegrityError)
def key_conflict(_: Request, __: Exception) -> JSONResponse:
    return JSONResponse({"detail": "This idempotency key cannot be used again"}, status_code=409)


@app.exception_handler(ledger.ChargeNotFound)
def charge_not_found(_: Request, __: Exception) -> JSONResponse:
    return JSONResponse({"detail": "Charge not found"}, status_code=404)


def open_account(db: Session, owner: str) -> Account:
    return ledger.customer_account(db, owner, wallet_settings().opening_credit)


def finish(db: Session, account: Account, transfer: Transfer) -> Receipt:
    receipt = Receipt(transfer_id=transfer.id, balance=ledger.balance(db, account))
    kind = transfer.kind
    # The receipt is sent only after the money has really moved
    db.commit()
    log.info("%s done: transfer=%s", kind, receipt.transfer_id)
    return receipt


@app.get("/wallet")
def wallet(owner: Customer, db: Database) -> Wallet:
    account = open_account(db, owner)
    movements = db.scalars(
        select(Transfer)
        .where(Transfer.customer_account_id == account.id)
        .order_by(Transfer.created_at.desc())
        .limit(50)
    )
    result = Wallet(
        balance=ledger.balance(db, account),
        movements=[
            Movement(id=t.id, kind=t.kind, amount=t.amount, created_at=t.created_at)
            for t in movements
        ],
    )
    db.commit()
    return result


@app.post("/wallet/top-ups", status_code=201)
def top_up(body: TopUp, key: Key, owner: Customer, db: Database) -> Receipt:
    account = open_account(db, owner)
    return finish(db, account, ledger.top_up(db, account, body.amount, key))


@app.post("/charges", status_code=201, dependencies=[Depends(service_only)])
def charge(body: Charge, key: Key, db: Database) -> Receipt:
    account = open_account(db, body.customer_id)
    return finish(db, account, ledger.charge(db, account, body.amount, key))


@app.post("/refunds", status_code=201, dependencies=[Depends(service_only)])
def refund(body: Refund, key: Key, db: Database) -> Receipt:
    account = open_account(db, body.customer_id)
    return finish(db, account, ledger.refund(db, account, key))


@app.get("/health/live")
def live() -> dict[str, str]:
    """Is the program running?"""
    return {"status": "UP"}


@app.get("/health/ready")
def ready(db: Database) -> dict[str, str]:
    """Can it do its job? Answers 503 if the database cannot be reached."""
    db.execute(text("SELECT 1"))
    return {"status": "UP"}
