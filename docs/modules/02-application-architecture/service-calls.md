# Module 02: Calls Between Services

Milestone 2.4. Built and run on 2026-12-24. Code: [HttpOrdersService.ts](../../../application/services/checkout/src/checkout/orders/HttpOrdersService.ts) in checkout, [OrderService.java](../../../application/services/orders/src/main/java/com/amazon/sample/orders/services/OrderService.java) in orders.

## 1. Overview

Checkout calls orders when a customer submits. Before this milestone it set no time limit and tried once, and a repeated submit created a second order. Now a slow or broken orders service gives a quick, clear answer, and a repeat is safe.

## 2. Concepts

| Term | Meaning |
|---|---|
| Timeout | The longest a caller waits. It means "I stopped waiting", not "it failed" |
| Idempotent | Doing it twice has the same effect as doing it once |
| Idempotency key | A unique value for one order. A retry reuses it, a new order gets a new one |
| Backoff | Waiting longer before each retry |
| Jitter | A random part in the wait, so many callers do not retry together |
| Circuit breaker | Stops calling a service that keeps failing, then tests it with one call |

## 3. Architecture

```mermaid
flowchart LR
    C[Customer] --> K[checkout :8085]
    K --> B{Circuit open?}
    B -->|yes| F[503 at once]
    B -->|no| O[orders :8083]
    O --> D[(Unique index on the key)]
```

## 4. Workflow

```mermaid
sequenceDiagram
    participant K as checkout
    participant O as orders
    K->>O: Order, key A
    Note over K: No answer in 2 s, stop waiting
    O->>O: Saves the order anyway
    K->>O: Order, key A again
    O-->>K: The first order, nothing new saved
```

Two repeats can arrive together and both find no earlier order. The unique index lets only one save, and orders returns that one to both.

## 5. Configuration

| Checkout variable | Default | Meaning |
|---|---|---|
| `RETAIL_CHECKOUT_ORDERS_TIMEOUT_MS` | `2000` | Wait for one attempt |
| `RETAIL_CHECKOUT_ORDERS_MAX_ATTEMPTS` | `3` | Attempts for one submit |
| `RETAIL_CHECKOUT_ORDERS_BREAKER_FAILURES` | `5` | Failed attempts in a row that open the circuit |
| `RETAIL_CHECKOUT_ORDERS_BREAKER_OPEN_MS` | `10000` | Time before one trial call |

Checkout does not start if a value is out of range. With the defaults, a customer waits up to about 6.6 seconds: three attempts and two short waits.

| Checkout answers | Meaning |
|---|---|
| `502` | Orders failed or refused the request |
| `503` | The circuit is open. Orders was not called |
| `504` | Orders did not answer in time. The order may exist |

Only timeouts, connection errors and `5xx` answers are retried. Repeating a `4xx` gives the same answer.

## 6. Commands

See the [quick reference](../../quick-reference/service-calls.md).

## 7. What the tests showed

In the Codespace, with orders slowed by 8 seconds:

| Test | Result |
|---|---|
| No timeout | The customer waited 8.02 seconds |
| 2-second timeout | `504` after 2.01 seconds, but the order was saved |
| Submit again, without a key | A second order |
| Submit again, with a key | Still one order |

Four automatic tests in orders also passed, one with eight repeats at the same moment. By Claude, with automatic tests against a fake orders service: retries reuse the key, a refused request is not retried, and the circuit opens after repeated failures and recovers.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| The duplicate was still created after the fix | Orders was still running the old code. The count went on from 5 instead of 0 | Restart the service after changing its code |
| A checkout with no address could count as a failure of orders | The request was built inside the protected call | Build it first. Found in review, before release |

A `201` did not prove success. Only counting the orders showed the duplicate.

## 9. Security and known limits

- The key is random, so nobody can guess another customer's key.
- Retries add load to a service in trouble. The attempt limit and the circuit breaker keep that small.
- Saving the checkout again, for example after going back a page, creates a new key. A submit after that is a new order.
- Each copy of checkout has its own circuit breaker.
- `/chaos` can slow or break a service, and has no sign-in. It must not be reachable from outside.

## 10. Quick revision

- Every network call needs a timeout.
- Add idempotency before retries, never after.
- Check first, but let the database enforce the rule.
- Retry temporary failures only, with growing, random waits.
