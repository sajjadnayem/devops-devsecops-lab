"""Settings, read from environment variables when the worker starts."""

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RETAIL_NOTIFICATION_", hide_input_in_errors=True)

    # amqp://user:password@host:5672/%2F
    rabbitmq_url: SecretStr
    max_attempts: int = Field(default=3, ge=1, le=20)
    retry_delay_ms: int = Field(default=5000, ge=100, le=3_600_000)
    # For practice: every notification fails
    simulate_failure: bool = False
