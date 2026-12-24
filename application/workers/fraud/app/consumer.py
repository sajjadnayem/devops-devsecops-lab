"""Reads order events from Kafka and reports unusual orders."""

import json
import logging
import threading
from collections import OrderedDict

from confluent_kafka import Consumer, KafkaException, Message

from app.config import Settings
from app.logs import accept_id, request_id

log = logging.getLogger("fraud")

REMEMBERED_EVENTS = 10_000


class Checker:
    """Checks each event once. Kafka may deliver the same event again."""

    def __init__(self, max_total: int) -> None:
        self.max_total = max_total
        self.seen: OrderedDict[str, None] = OrderedDict()

    def check(self, value: bytes | None) -> str:
        """Returns ok, suspicious, repeated, ignored or unreadable."""
        try:
            event = json.loads(value or b"")
            event_id, kind = event["id"], event["type"]
            # The same ID that the customer's request had
            request_id.set(accept_id(event.get("requestId")))
            if kind != "order.created":
                return "ignored"  # a new kind of event must not stop us
            order, total = event["orderId"], int(event["total"])
        except (KeyError, TypeError, ValueError):
            return "unreadable"

        if event_id in self.seen:
            return "repeated"
        self.seen[event_id] = None
        if len(self.seen) > REMEMBERED_EVENTS:
            self.seen.popitem(last=False)

        if total > self.max_total:
            log.warning("suspicious order: order=%s total=%s", order, total)
            return "suspicious"
        return "ok"


def report_partitions(_: Consumer, partitions: list) -> None:
    log.info("partitions assigned: %s", sorted(p.partition for p in partitions))


def consume(consumer: Consumer, checker: Checker, stop: threading.Event) -> None:
    while not stop.is_set():
        message: Message | None = consumer.poll(1.0)
        if message is None:
            continue
        if message.error():
            # The client reconnects by itself
            log.warning("kafka: %s", message.error().str())
            continue

        result = checker.check(message.value())
        log.info(
            "event checked: partition=%s offset=%s result=%s",
            message.partition(), message.offset(), result,
        )
        # Remember our place only after the work is done
        try:
            consumer.commit(message, asynchronous=False)
        except KafkaException as error:
            # The event will come again, and we will recognise it
            log.warning("place not saved: %s", error)


def run(settings: Settings, stop: threading.Event) -> None:
    consumer = Consumer(
        {
            "bootstrap.servers": settings.kafka_brokers,
            "group.id": settings.group,
            "enable.auto.commit": False,
            # A new group starts at the oldest event
            "auto.offset.reset": "earliest",
        },
        logger=logging.getLogger("kafka-client"),
    )
    consumer.subscribe([settings.topic], on_assign=report_partitions)
    log.info("reading topic=%s group=%s", settings.topic, settings.group)
    try:
        consume(consumer, Checker(settings.max_total), stop)
    finally:
        # Leaves the group, so others take over our partitions at once
        consumer.close()
        log.info("stopped")
