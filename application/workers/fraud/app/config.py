"""Settings, read from environment variables when the consumer starts."""

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RETAIL_FRAUD_")

    # host:port, separated by commas
    kafka_brokers: str
    topic: str = "orders"
    # Consumers with the same group share the work. A new group reads everything.
    group: str = "fraud"
    # Orders with a higher total are reported
    max_total: int = Field(default=20_000, ge=1)
