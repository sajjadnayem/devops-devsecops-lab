"""Needs an empty PostgreSQL database, set with the RETAIL_WALLET_DB_ variables."""

import json
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

SERVICE_KEY = "test-" * 8
os.environ["RETAIL_WALLET_SERVICE_KEY"] = SERVICE_KEY
os.environ["RETAIL_WALLET_IDENTITY_URL"] = "http://127.0.0.1:1"

from app.auth import customer_id  # noqa: E402
from app.db import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    command.upgrade(Config("alembic.ini"), "head")
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def customer(client):
    """A new customer with 100 in the wallet."""
    owner = str(uuid.uuid4())
    app.dependency_overrides[customer_id] = lambda: owner
    reply = client.post("/wallet/top-ups", json={"amount": 100}, headers=key("first"))
    assert reply.status_code == 201
    yield owner
    app.dependency_overrides.clear()


def key(value):
    return {"Idempotency-Key": value, "X-Service-Key": SERVICE_KEY}


def charge(client, owner, amount, value):
    body = {"customer_id": owner, "amount": amount}
    return client.post("/charges", json=body, headers=key(value))


def test_repeated_charge_takes_the_money_once(client, customer):
    value = str(uuid.uuid4())
    first, second = (charge(client, customer, 30, value) for _ in range(2))
    assert first.json() == second.json()
    assert client.get("/wallet").json()["balance"] == 70


def test_charges_at_the_same_moment_cannot_overspend(client, customer):
    with ThreadPoolExecutor(8) as pool:
        replies = list(pool.map(lambda i: charge(client, customer, 30, uuid.uuid4().hex), range(8)))
    assert sorted(r.status_code for r in replies) == [201] * 3 + [402] * 5
    assert client.get("/wallet").json()["balance"] == 10


def test_key_cannot_be_reused_for_another_amount(client, customer):
    value = str(uuid.uuid4())
    assert charge(client, customer, 30, value).status_code == 201
    assert charge(client, customer, 40, value).status_code == 409


def test_refund_once_and_the_key_is_finished(client, customer):
    value = str(uuid.uuid4())
    charge(client, customer, 30, value)
    for _ in range(2):
        reply = client.post("/refunds", json={"customer_id": customer}, headers=key(value))
        assert reply.json()["balance"] == 100
    assert charge(client, customer, 30, value).status_code == 409


def test_charge_needs_the_service_key(client):
    headers = {"Idempotency-Key": "k", "X-Service-Key": "wrong"}
    body = {"customer_id": "someone", "amount": 1}
    assert client.post("/charges", json=body, headers=headers).status_code == 401


def test_bad_token_is_refused(client):
    headers = {"Authorization": "Bearer not-a-token"}
    assert client.get("/wallet", headers=headers).status_code == 401


def test_ledger_adds_up_and_cannot_be_changed(client, customer):
    with engine().connect() as db:
        assert db.scalar(text("SELECT sum(amount) FROM entries")) == 0
    for statement in ("UPDATE entries SET amount = 1", "DELETE FROM transfers"):
        with pytest.raises(DBAPIError, match="append-only"), engine().begin() as db:
            db.execute(text(statement))


def test_unbalanced_transfer_is_refused(client, customer):
    with pytest.raises(DBAPIError, match="add up to zero"), engine().begin() as db:
        db.execute(text(
            "INSERT INTO entries (transfer_id, account_id, amount) "
            "SELECT id, customer_account_id, 5 FROM transfers LIMIT 1"
        ))


def test_contract_with_checkout(client):
    """Checkout's own tests use the same file."""
    path = Path(__file__).parents[3] / "contracts" / "checkout-wallet.json"
    contract = json.loads(path.read_text())
    request, codes = contract["request"], contract["statusCodes"]
    owner = request["body"]["customer_id"]
    headers = request["headers"] | {request["secretHeader"]: SERVICE_KEY}

    reply = client.post("/charges", json=request["body"], headers=headers)
    assert reply.status_code == codes["notEnoughMoney"]

    app.dependency_overrides[customer_id] = lambda: owner
    client.post("/wallet/top-ups", json={"amount": 1000}, headers=key("contract"))
    app.dependency_overrides.clear()
    reply = client.post("/charges", json=request["body"], headers=headers)
    assert reply.status_code == codes["paid"]


def test_request_id_is_kept_or_replaced(client):
    def returned(value):
        return client.get("/health/live", headers={"X-Request-ID": value}).headers["x-request-id"]

    assert returned("test-request-1") == "test-request-1"
    assert returned('forged", "level": "x') != 'forged", "level": "x'
