"""Identity service: register, sign in, and prove who you are."""

import logging
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated, Any

import jwt
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.exc import TimeoutError as PoolTimeoutError
from sqlalchemy.orm import Session

from app import tokens
from app.config import token_settings
from app.db import User, engine, session
from app.logs import RequestIdMiddleware
from app.passwords import hash_password, verify_password

log = logging.getLogger("identity")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # Read the settings and the key now, so a mistake stops the service at
    # startup and not at the first sign-in.
    engine()
    log.info("signing key loaded, kid=%s", tokens.key_id())
    yield
    engine().dispose()


app = FastAPI(title="identity", lifespan=lifespan)
app.add_middleware(RequestIdMiddleware)
bearer = HTTPBearer()

Database = Annotated[Session, Depends(session)]


class Registration(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class Login(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class Profile(BaseModel):
    id: uuid.UUID
    email: str
    role: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


@app.exception_handler(OperationalError)
@app.exception_handler(PoolTimeoutError)
def database_unavailable(_: Request, error: Exception) -> JSONResponse:
    # The details go to our log. The caller only learns that we are unavailable.
    log.error("database unavailable: %s", error)
    return JSONResponse({"detail": "Service temporarily unavailable"}, status_code=503)


@app.exception_handler(RequestValidationError)
def invalid_request(_: Request, error: RequestValidationError) -> JSONResponse:
    # Say what is wrong, but never send the rejected value back: it may be a password
    problems = [{"field": e["loc"][-1], "problem": e["msg"]} for e in error.errors()]
    return JSONResponse({"detail": problems}, status_code=422)


def current_claims(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer)],
) -> dict[str, Any]:
    """Authentication: who are you?"""
    try:
        return tokens.read_token(credentials.credentials)
    except jwt.InvalidTokenError as error:
        # Log the reason, never the token
        log.warning("token rejected: %s", type(error).__name__)
        raise HTTPException(
            401, "Invalid or expired token", headers={"WWW-Authenticate": "Bearer"}
        ) from None


Claims = Annotated[dict[str, Any], Depends(current_claims)]


def require_admin(claims: Claims) -> None:
    """Authorization: are you allowed to do this?"""
    if claims["role"] != "admin":
        log.warning("access denied: user=%s role=%s", claims["sub"], claims["role"])
        raise HTTPException(403, "Admin role required")


@app.post("/auth/register", status_code=201)
def register(body: Registration, db: Database) -> Profile:
    user = User(email=body.email.lower(), password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "Email already registered") from None
    log.info("user registered: user=%s", user.id)
    return Profile(id=user.id, email=user.email, role=user.role)


@app.post("/auth/login")
def login(body: Login, db: Database) -> Token:
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not verify_password(body.password, user.password_hash if user else None):
        log.warning("sign-in failed")
        # The same answer for a wrong email and a wrong password
        raise HTTPException(401, "Wrong email or password")
    log.info("sign-in succeeded: user=%s", user.id)
    return Token(
        access_token=tokens.create_token(user.id, user.role),
        expires_in=token_settings().minutes * 60,
    )


@app.get("/auth/me")
def me(claims: Claims) -> dict[str, Any]:
    """Shows what the token says. It does not ask the database."""
    return claims


@app.get("/admin/users", dependencies=[Depends(require_admin)])
def list_users(db: Database) -> list[Profile]:
    users = db.scalars(select(User).order_by(User.created_at).limit(100))
    return [Profile(id=u.id, email=u.email, role=u.role) for u in users]


@app.get("/.well-known/jwks.json")
def jwks() -> dict[str, Any]:
    return tokens.public_keys()


@app.get("/health/live")
def live() -> dict[str, str]:
    """Is the program running?"""
    return {"status": "UP"}


@app.get("/health/ready")
def ready(db: Database) -> dict[str, str]:
    """Can it do its job? Answers 503 if the database cannot be reached."""
    db.execute(text("SELECT 1"))
    return {"status": "UP"}
