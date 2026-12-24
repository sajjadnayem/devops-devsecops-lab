"""Needs an empty PostgreSQL database, set with the RETAIL_IDENTITY_DB_ variables."""

import os
import tempfile
import uuid
from pathlib import Path

import jwt
import pytest
from alembic import command
from alembic.config import Config
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

key = ec.generate_private_key(ec.SECP256R1())
key_file = Path(tempfile.mkdtemp()) / "signing-key.pem"
key_file.write_bytes(
    key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
)
os.environ["RETAIL_IDENTITY_TOKEN_PRIVATE_KEY_FILE"] = str(key_file)

from app.main import app  # noqa: E402

PASSWORD = "practice-password-1"


@pytest.fixture(scope="session")
def client():
    command.upgrade(Config("alembic.ini"), "head")
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def token(client):
    account = {"email": f"{uuid.uuid4().hex}@example.com", "password": PASSWORD}
    assert client.post("/auth/register", json=account).status_code == 201
    assert client.post("/auth/register", json=account).status_code == 409
    wrong = account | {"password": "wrong-password-1"}
    assert client.post("/auth/login", json=wrong).status_code == 401
    return client.post("/auth/login", json=account).json()["access_token"]


def get(client, path, token):
    return client.get(path, headers={"Authorization": f"Bearer {token}"}).status_code


def test_customer_can_sign_in_but_is_not_admin(client, token):
    assert get(client, "/auth/me", token) == 200
    assert get(client, "/admin/users", token) == 403


def test_forged_tokens_are_refused(client, token):
    claims = jwt.decode(token, options={"verify_signature": False}) | {"role": "admin"}
    other_key = ec.generate_private_key(ec.SECP256R1())
    assert get(client, "/admin/users", jwt.encode(claims, other_key, "ES256")) == 401
    assert get(client, "/admin/users", jwt.encode(claims, None, "none")) == 401
    expired = claims | {"iat": 1, "exp": 2}
    assert get(client, "/admin/users", jwt.encode(expired, key, "ES256")) == 401


def test_rejected_password_is_not_repeated(client):
    reply = client.post("/auth/register", json={"email": "a@example.com", "password": "short1"})
    assert reply.status_code == 422
    assert "short1" not in reply.text
