import json

import pytest

from app.consumer import Checker


def event(event_id="e1", total=100, **changes):
    fields = {"id": event_id, "type": "order.created", "orderId": "o1", "total": total}
    return json.dumps(fields | changes).encode()


def test_normal_and_suspicious_orders():
    checker = Checker(max_total=1000)
    assert checker.check(event("e1", 1000)) == "ok"
    assert checker.check(event("e2", 1001)) == "suspicious"


def test_repeated_event_is_checked_once():
    checker = Checker(max_total=1000)
    assert [checker.check(event()) for _ in range(2)] == ["ok", "repeated"]


def test_other_events_are_ignored():
    assert Checker(1000).check(event(type="order.cancelled")) == "ignored"


@pytest.mark.parametrize("value", [None, b"", b"not json", b"[]", b"{}", b"\xff", event(total="x")])
def test_broken_events_do_not_stop_the_consumer(value):
    assert Checker(1000).check(value) == "unreadable"
