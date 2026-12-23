"""Creates and checks signed tokens (JWT)."""

import hashlib
import uuid
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from typing import Any

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from jwt.algorithms import ECAlgorithm

from app.config import token_settings

ALGORITHM = "ES256"


@lru_cache
def private_key() -> ec.EllipticCurvePrivateKey:
    data = token_settings().private_key_file.read_bytes()
    key = serialization.load_pem_private_key(data, password=None)
    if not isinstance(key, ec.EllipticCurvePrivateKey) or key.curve.name != "secp256r1":
        raise ValueError("The signing key must be an EC key on curve P-256")
    return key


@lru_cache
def key_id() -> str:
    """A short name for the key, so services know which one signed a token."""
    der = private_key().public_key().public_bytes(
        serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo
    )
    return hashlib.sha256(der).hexdigest()[:16]


def create_token(user_id: uuid.UUID, role: str) -> str:
    settings = token_settings()
    now = datetime.now(UTC)
    claims = {
        "iss": settings.issuer,
        "aud": settings.audience,
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=settings.minutes),
        "jti": str(uuid.uuid4()),
    }
    return jwt.encode(claims, private_key(), algorithm=ALGORITHM, headers={"kid": key_id()})


def read_token(token: str) -> dict[str, Any]:
    """Returns the claims, or raises jwt.InvalidTokenError."""
    settings = token_settings()
    return jwt.decode(
        token,
        private_key().public_key(),
        # Never take the algorithm from the token itself
        algorithms=[ALGORITHM],
        issuer=settings.issuer,
        audience=settings.audience,
        options={"require": ["exp", "iat", "iss", "aud", "sub", "role"]},
    )


def public_keys() -> dict[str, Any]:
    """The public key in the standard JWKS format, for other services."""
    key = ECAlgorithm.to_jwk(private_key().public_key(), as_dict=True)
    return {"keys": [{**key, "kid": key_id(), "use": "sig", "alg": ALGORITHM}]}
