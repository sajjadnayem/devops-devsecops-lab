"""Starts the consumer: python -m app"""

import logging
import signal
import threading

from app.config import Settings
from app.consumer import run

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

stop = threading.Event()
for name in (signal.SIGTERM, signal.SIGINT):
    # Finish the current event, then stop
    signal.signal(name, lambda *_: stop.set())

run(Settings(), stop)
