"""Who is calling: a customer with a token, or the checkout service with its key."""

import hmac
import logging
from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import Depends, Header, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import PyJWKClientConnectionError

from app.config import wallet_settings

log = logging.getLogger("wallet")
bearer = HTTPBearer()


@lru_cache
def key_client() -> jwt.PyJWKClient:
    # Fetches identity's public key when first needed, then remembers it
    url = f"{wallet_settings().identity_url.rstrip('/')}/.well-known/jwks.json"
    return jwt.PyJWKClient(url, timeout=3)


def customer_id(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer)],
) -> str:
    settings = wallet_settings()
    try:
        key = key_client().get_signing_key_from_jwt(credentials.credentials)
        claims = jwt.decode(
            credentials.credentials,
            key,
            algorithms=["ES256"],
            issuer=settings.token_issuer,
            audience=settings.token_audience,
            options={"require": ["exp", "iat", "iss", "aud", "sub"]},
        )
    except PyJWKClientConnectionError:
        log.error("identity unreachable, cannot check tokens")
        raise HTTPException(503, "Service temporarily unavailable") from None
    except jwt.PyJWTError as error:
        log.warning("token rejected: %s", type(error).__name__)
        raise HTTPException(
            401, "Invalid or expired token", headers={"WWW-Authenticate": "Bearer"}
        ) from None
    return claims["sub"]


def service_only(x_service_key: Annotated[str, Header()] = "") -> None:
    expected = wallet_settings().service_key.get_secret_value()
    # Takes the same time for every wrong key, so timing gives nothing away
    if not hmac.compare_digest(x_service_key.encode(), expected.encode()):
        log.warning("wrong or missing service key")
        raise HTTPException(401, "Service key required")
