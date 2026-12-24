"""Starts the consumer: python -m app"""

import signal
import threading

from app import logs
from app.config import Settings
from app.consumer import run

logs.setup("fraud")

stop = threading.Event()
for name in (signal.SIGTERM, signal.SIGINT):
    # Finish the current event, then stop
    signal.signal(name, lambda *_: stop.set())

run(Settings(), stop)
