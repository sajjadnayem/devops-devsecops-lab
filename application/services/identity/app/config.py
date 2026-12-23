"""Settings, read from environment variables when the service starts."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class ServerSettings(BaseSettings):
    # Containers will need HOST=0.0.0.0. Until then, stay private.
    host: str = "127.0.0.1"
    port: int = 8080


class DatabaseSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RETAIL_IDENTITY_DB_", hide_input_in_errors=True)

    # No default for endpoint or password: a missing one stops the service.
    # hide_input_in_errors keeps the password out of the startup log.
    endpoint: str
    name: str = "identity"
    user: str = "identity_user"
    password: SecretStr


class TokenSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RETAIL_IDENTITY_TOKEN_")

    private_key_file: Path
    # Too short locks everyone out. Too long helps whoever steals a token.
    minutes: int = Field(default=15, ge=1, le=60)
    issuer: str = "retail-identity"
    audience: str = "retail-store"


@lru_cache
def database_settings() -> DatabaseSettings:
    return DatabaseSettings()


@lru_cache
def token_settings() -> TokenSettings:
    return TokenSettings()
