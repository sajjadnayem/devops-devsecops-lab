"""Reads new orders from RabbitMQ and sends a simulated confirmation for each.

notifications        jobs to do
notifications.retry  failed jobs. RabbitMQ moves them back after a delay
notifications.dead   jobs that failed every attempt, or cannot be read
"""

import json
import logging
import threading

import pika
from pika.adapters.blocking_connection import BlockingChannel
from pika.exceptions import AMQPChannelError, AMQPConnectionError

from app.config import Settings
from app.logs import accept_id, request_id

log = logging.getLogger("notification")

EXCHANGE = "orders-exchange"  # the orders service announces new orders here
QUEUE = "notifications"
RETRY_QUEUE = f"{QUEUE}.retry"
DEAD_QUEUE = f"{QUEUE}.dead"


class SendFailed(Exception):
    pass


def declare(channel: BlockingChannel, settings: Settings) -> None:
    """Creates what is missing. Durable queues survive a broker restart."""
    channel.exchange_declare(EXCHANGE, exchange_type="fanout", durable=True)
    channel.queue_declare(DEAD_QUEUE, durable=True)
    channel.queue_declare(
        RETRY_QUEUE,
        durable=True,
        arguments={
            "x-message-ttl": settings.retry_delay_ms,
            "x-dead-letter-exchange": "",
            "x-dead-letter-routing-key": QUEUE,
        },
    )
    channel.queue_declare(
        QUEUE,
        durable=True,
        arguments={"x-dead-letter-exchange": "", "x-dead-letter-routing-key": RETRY_QUEUE},
    )
    channel.queue_bind(QUEUE, EXCHANGE)


def earlier_failures(properties: pika.BasicProperties) -> int:
    """RabbitMQ counts in the x-death header how often our queue rejected the job."""
    for death in (properties.headers or {}).get("x-death", []):
        if death.get("queue") == QUEUE and death.get("reason") == "rejected":
            return death.get("count", 0)
    return 0


def order_id(body: bytes) -> str:
    """Raises ValueError if this is not an order."""
    try:
        value = json.loads(body)["order"]["id"]
    except (KeyError, TypeError, UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError(f"not an order event: {type(error).__name__}") from None
    if not isinstance(value, str) or not value:
        raise ValueError("not an order event: no order ID")
    return value


def send(order: str, settings: Settings) -> None:
    if settings.simulate_failure:
        raise SendFailed("simulated failure")
    log.info("confirmation sent: order=%s", order)


def move_to_dead(channel: BlockingChannel, tag: int, body: bytes, reason: str) -> None:
    # Publish first, then acknowledge. The other way round could lose the job.
    channel.basic_publish(
        "",
        DEAD_QUEUE,
        body,
        pika.BasicProperties(
            delivery_mode=pika.DeliveryMode.Persistent,
            headers={"x-reason": reason, "x-request-id": request_id.get()},
        ),
        mandatory=True,
    )
    channel.basic_ack(tag)
    log.error("moved to %s: %s", DEAD_QUEUE, reason)


def handle(
    channel: BlockingChannel,
    tag: int,
    properties: pika.BasicProperties,
    body: bytes,
    settings: Settings,
) -> None:
    # The same ID that the customer's request had
    request_id.set(accept_id((properties.headers or {}).get("x-request-id")))
    try:
        order = order_id(body)
    except ValueError as error:
        # Trying again cannot repair a broken message
        move_to_dead(channel, tag, body, str(error))
        return

    attempt = earlier_failures(properties) + 1
    try:
        send(order, settings)
    except SendFailed as error:
        log.warning("attempt %s failed: order=%s %s", attempt, order, error)
        if attempt >= settings.max_attempts:
            move_to_dead(channel, tag, body, f"failed {attempt} times: {error}")
        else:
            channel.basic_reject(tag, requeue=False)
        return
    channel.basic_ack(tag)


def consume(settings: Settings, stop: threading.Event) -> None:
    parameters = pika.URLParameters(settings.rabbitmq_url.get_secret_value())
    with pika.BlockingConnection(parameters) as connection:
        channel = connection.channel()
        # The broker confirms each message we publish
        channel.confirm_delivery()
        declare(channel, settings)
        channel.basic_qos(prefetch_count=10)
        log.info("waiting for orders")
        # Wakes up every second to see if it should stop
        for method, properties, body in channel.consume(QUEUE, inactivity_timeout=1):
            if method is not None:
                handle(channel, method.delivery_tag, properties, body, settings)
            if stop.is_set():
                break
        # Jobs we received but did not start go back to the queue
        channel.cancel()


def run(settings: Settings, stop: threading.Event) -> None:
    while not stop.is_set():
        try:
            consume(settings, stop)
        except AMQPChannelError:
            # For example, a queue exists with other settings. Waiting will not help.
            raise
        except AMQPConnectionError as error:
            log.warning("RabbitMQ unavailable, trying again: %s", type(error).__name__)
            stop.wait(2)
    log.info("stopped")
