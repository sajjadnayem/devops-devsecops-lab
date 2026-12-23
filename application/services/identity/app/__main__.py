"""Starts the service: python -m app"""

import logging

import uvicorn

from app.config import ServerSettings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

settings = ServerSettings()
uvicorn.run(
    "app.main:app",
    host=settings.host,
    port=settings.port,
    log_config=None,
    # On SIGTERM, give running requests up to 10 seconds to finish
    timeout_graceful_shutdown=10,
)
