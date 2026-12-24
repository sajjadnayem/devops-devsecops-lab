# Module 02: Logs, Request IDs, Validation and Feature Flags

Milestone 2.10. Run in the Codespace on 2026-12-24. Code: [logs.py](../../../application/services/identity/app/logs.py), [request-context.ts](../../../application/services/checkout/src/common/request-context.ts), [RequestIdFilter.java](../../../application/services/orders/src/main/java/com/amazon/sample/orders/web/RequestIdFilter.java), [FeatureFlags.ts](../../../application/services/checkout/src/common/FeatureFlags.ts).

## 1. Overview

One order passes through many services. A shared request ID connects their log lines, so one search shows the whole path.

## 2. Concepts

| Term | Meaning |
|---|---|
| Structured log | One JSON object per line. Tools can filter by field |
| Request ID, or correlation ID | One value that every service writes in its logs and passes on |
| Schema validation | Checking the shape and limits of input before using it |
| Feature flag | A switch that changes behaviour without a deployment |

## 3. How the ID travels

```mermaid
flowchart LR
    C[checkout] -->|X-Request-ID header| W[wallet]
    C -->|X-Request-ID header| O[orders]
    O -->|x-request-id message header| R[[RabbitMQ]] --> N[notification]
    O -->|requestId in the event| K[[Kafka]] --> F[fraud]
```

A real trace from the check script, with the IDs shortened:

```text
checkout: POST /checkout/e2a9.../submit 201
wallet:   charge done: transfer=3639...
orders:   Order created: b6be...
worker:   confirmation sent: order=b6be...
fraud-1:  event checked: partition=1 offset=1 result=ok
```

## 4. Configuration

| Setting | Service | Effect |
|---|---|---|
| `RETAIL_CHECKOUT_LOG_FORMAT=json` | checkout | JSON logs |
| `LOGGING_STRUCTURED_FORMAT_CONSOLE=logstash` | orders | JSON logs |
| `RETAIL_CHECKOUT_FEATURES` | checkout | Features that are on by default |
| `SET feature:free-shipping on` in Redis | checkout | Changes it while running, and wins over the default |

Our Python services always write JSON.

## 5. Validation

| Input | Limit |
|---|---|
| Quantity | 1 to 1000 |
| Items in one checkout | 100 |
| Address fields | 255 characters |

Orders checks its input again. A service should not rely on its caller. When orders refuses after the payment, checkout refunds the wallet.

## 6. Problems and fixes

| Problem | Fix |
|---|---|
| Orders printed customers' names and addresses to its log | Removed. Logs are copied to many places and kept for a long time |

## 7. Security and known limits

- An ID from outside is accepted only as 8 to 64 letters, digits and hyphens. Otherwise somebody could write false log lines.
- Never log tokens, passwords, emails or addresses.
- The store UI does not forward request IDs, so a trace starts at checkout.
- A request ID shows the path, not the time spent in each step. Distributed tracing adds that later.
- A flag that stays forever becomes hidden configuration. Remove it when the decision is made.
