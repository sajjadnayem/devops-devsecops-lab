# Module 02: RabbitMQ

Milestone 2.7. Run in the Codespace on 2026-12-24 with RabbitMQ 4.4.2. Code: [application/workers/notification](../../../application/workers/notification/README.md).

## 1. Overview

Orders announces each new order. A worker reads the announcements and sends a simulated confirmation. The customer does not wait for it.

## 2. Concepts

| Term | Meaning |
|---|---|
| Exchange | Receives messages and passes them to queues |
| Fanout exchange | Passes a copy to every connected queue |
| Durable queue, persistent message | Both are needed to survive a broker restart |
| Acknowledgement | "Done, you can delete it". Without one, the message is delivered again |
| Dead-letter queue | Where messages go that could not be processed |
| Prefetch | How many unfinished messages one worker may hold |

## 3. Architecture and workflow

```mermaid
flowchart LR
    O[orders] --> X{{orders-exchange}}
    X --> N[[notifications]]
    N --> W[worker]
    W -->|failed| R[[notifications.retry]]
    R -->|after 5 s| N
    W -->|3rd failure, or unreadable| D[[notifications.dead]]
```

The retry queue has no reader. Its messages expire, and RabbitMQ then moves them back.

## 4. Configuration

Settings are in the [worker README](../../../application/workers/notification/README.md). Orders needs `RETAIL_ORDERS_MESSAGING_PROVIDER=rabbitmq` and the address, username and password.

## 5. Commands

See [Wallet, Redis and RabbitMQ](../../quick-reference/wallet-redis-rabbitmq.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| Two orders | Two confirmations |
| An unreadable message | Straight to the dead queue. Trying again cannot repair it |
| Restart the broker | The message was still there, and orders and the worker reconnected |
| Every send fails | Three attempts, then the dead queue |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| The imported code would not work with a current broker | It created a queue that was neither durable nor exclusive. RabbitMQ 4.3 and later refuse those. Found by reading, before running | Removed. Nothing read it, so it would also have grown without end |

## 8. Security and known limits

- Orders publishes after saving. A crash in between loses the confirmation. Kafka events use an outbox to avoid this, in 2.8.
- An order placed before the worker's queue exists is not announced to it. Start the worker once first.
- A worker that crashes after sending, but before acknowledging, sends twice.
- Alert on the dead queue. Nobody reads it otherwise.

## 9. Quick revision

- Acknowledge after the work, never before.
- Retry temporary failures. Put broken messages aside at once.
- At least once means duplicates are possible.
