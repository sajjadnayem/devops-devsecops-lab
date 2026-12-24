"""Settings, read from environment variables when the service starts."""

from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class ServerSettings(BaseSettings):
    # Containers will need HOST=0.0.0.0. Until then, stay private.
    host: str = "127.0.0.1"
    port: int = 8080


class DatabaseSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RETAIL_WALLET_DB_", hide_input_in_errors=True)

    endpoint: str
    name: str = "wallet"
    user: str = "wallet_user"
    password: SecretStr


class WalletSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RETAIL_WALLET_", hide_input_in_errors=True)

    # Checkout proves itself with this key. Customers use a token instead.
    service_key: SecretStr = Field(min_length=32)
    # Where to get the public key that checks customers' tokens
    identity_url: str
    token_issuer: str = "retail-identity"
    token_audience: str = "retail-store"
    # Practice money given to each new wallet
    opening_credit: int = Field(default=0, ge=0, le=100_000)


@lru_cache
def database_settings() -> DatabaseSettings:
    return DatabaseSettings()


@lru_cache
def wallet_settings() -> WalletSettings:
    return WalletSettings()
