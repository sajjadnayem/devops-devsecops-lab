"""Starts the worker: python -m app"""

import logging
import signal
import threading

from app import logs
from app.config import Settings
from app.worker import run

logs.setup("notification")
logging.getLogger("pika").setLevel(logging.CRITICAL)

stop = threading.Event()
for name in (signal.SIGTERM, signal.SIGINT):
    # Finish the current job, then stop
    signal.signal(name, lambda *_: stop.set())

run(Settings(), stop)
