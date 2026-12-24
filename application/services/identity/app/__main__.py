"""Starts the service: python -m app"""

import uvicorn

from app import logs
from app.config import ServerSettings

logs.setup("identity")

settings = ServerSettings()
uvicorn.run(
    "app.main:app",
    host=settings.host,
    port=settings.port,
    log_config=None,
    # On SIGTERM, give running requests up to 10 seconds to finish
    timeout_graceful_shutdown=10,
)
