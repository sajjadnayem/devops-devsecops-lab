import pika
import pytest

from app.config import Settings
from app.worker import DEAD_QUEUE, QUEUE, handle

ORDER = b'{"order": {"id": "order-1", "orderItems": []}}'


class FakeChannel:
    def __init__(self):
        self.calls = []

    def basic_ack(self, tag):
        self.calls.append("ack")

    def basic_reject(self, tag, requeue):
        assert requeue is False
        self.calls.append("reject")

    def basic_publish(self, exchange, routing_key, body, properties, mandatory):
        self.calls.append(f"publish {routing_key}")


def run(body, failures=0, simulate_failure=False):
    channel = FakeChannel()
    deaths = [
        {"queue": f"{QUEUE}.retry", "reason": "expired", "count": failures},
        {"queue": QUEUE, "reason": "rejected", "count": failures},
    ]
    properties = pika.BasicProperties(headers={"x-death": deaths} if failures else None)
    settings = Settings(rabbitmq_url="amqp://unused", simulate_failure=simulate_failure)
    handle(channel, 1, properties, body, settings)
    return channel.calls


def test_success_is_acknowledged():
    assert run(ORDER) == ["ack"]


@pytest.mark.parametrize("failures", [0, 1])
def test_failure_goes_to_the_retry_queue(failures):
    assert run(ORDER, failures, simulate_failure=True) == ["reject"]


def test_last_failure_goes_to_the_dead_queue():
    assert run(ORDER, 2, simulate_failure=True) == [f"publish {DEAD_QUEUE}", "ack"]


@pytest.mark.parametrize("body", [b"not json", b"[]", b"{}", b'{"order": {"id": null}}', b"\xff"])
def test_broken_message_goes_to_the_dead_queue_at_once(body):
    assert run(body) == [f"publish {DEAD_QUEUE}", "ack"]
