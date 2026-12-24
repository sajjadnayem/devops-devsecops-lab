"""Logs as one JSON object per line, each with the ID of the request it belongs to.

The same file is used by identity, wallet and the workers.
"""

import json
import logging
import re
import uuid
from contextvars import ContextVar
from datetime import UTC, datetime

request_id: ContextVar[str] = ContextVar("request_id", default="")

_VALID_ID = re.compile(r"[A-Za-z0-9-]{8,64}")


def accept_id(value: object) -> str:
    """Keeps a well-formed ID and replaces anything else, so nobody can forge log lines."""
    if isinstance(value, str) and _VALID_ID.fullmatch(value):
        return value
    return uuid.uuid4().hex


class JsonFormatter(logging.Formatter):
    def __init__(self, service: str) -> None:
        super().__init__()
        self.service = service

    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(timespec="milliseconds"),
            "level": record.levelname,
            "service": self.service,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if request_id.get():
            entry["requestId"] = request_id.get()
        if record.exc_info:
            entry["error"] = self.formatException(record.exc_info)
        return json.dumps(entry)


def setup(service: str) -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(JsonFormatter(service))
    logging.basicConfig(level=logging.INFO, handlers=[handler], force=True)


class RequestIdMiddleware:
    """Takes X-Request-ID from the caller, or creates one, and sends it back."""

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        given = dict(scope["headers"]).get(b"x-request-id", b"").decode("latin-1")
        current = accept_id(given)
        request_id.set(current)

        async def send_with_id(message) -> None:
            if message["type"] == "http.response.start":
                message["headers"] = [
                    *message.get("headers", []), (b"x-request-id", current.encode())
                ]
            await send(message)

        await self.app(scope, receive, send_with_id)
