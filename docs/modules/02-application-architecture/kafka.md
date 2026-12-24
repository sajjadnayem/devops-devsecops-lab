# Module 02: Kafka and the Outbox

Milestone 2.8. Run in the Codespace on 2026-12-24 with Kafka 4.3.2. Code: [OrderOutbox.java](../../../application/services/orders/src/main/java/com/amazon/sample/orders/outbox/OrderOutbox.java) and the [fraud consumer](../../../application/workers/fraud/README.md).

## 1. Overview

Orders sends an event for each new order to Kafka. A fraud consumer reads them and reports orders with a high total.

## 2. Concepts

| Term | Meaning |
|---|---|
| Topic | A named list of events. Events stay after they are read |
| Partition | One part of a topic. Order is kept inside a partition only |
| Key | Decides the partition. We use the order ID |
| Offset | The place of an event in its partition |
| Consumer group | Consumers that share the work. Each partition goes to one of them |
| Outbox | A table that holds events until Kafka has them |

## 3. Architecture and workflow

```mermaid
flowchart LR
    S[Submit] --> T[One transaction]
    T --> O[(orders)]
    T --> B[(outbox)]
    B --> R[Relay, every 0.5 s]
    R --> K[[Kafka topic: orders]]
    R -->|then delete| B
    K --> F[fraud group]
    K --> N[any new group, from the start]
```

Writing to the database and to Kafka are two separate actions, and a crash can happen between them. With the outbox, the order and its event are saved together or not at all.

## 4. RabbitMQ or Kafka

| | RabbitMQ | Kafka |
|---|---|---|
| Message means | Do this job | This happened |
| After reading | Deleted | Kept |
| A new reader gets | Only new messages | Old events too |
| Failed message | Retry and dead-letter queues | The reader decides. Its offset moves on or waits |
| We use it for | Confirmations | Fraud checks, later analytics |

## 5. Configuration

| Variable | Where | Meaning |
|---|---|---|
| `RETAIL_ORDERS_KAFKA_BROKERS` | orders | Empty means no outbox and no events |
| `RETAIL_ORDERS_KAFKA_TOPIC` | orders | `orders`. Create the topic first |
| `RETAIL_FRAUD_...` | fraud consumer | See its [README](../../../application/workers/fraud/README.md) |

## 6. Commands

See the [quick reference](../../quick-reference/kafka.md).

## 7. What the tests showed

| Test | Result |
|---|---|
| Three orders | Three events |
| Submit while Kafka was stopped | The customer got `201`. The event arrived after Kafka started again |
| Second consumer in the same group | The 3 partitions were shared, 2 and 1 |
| Consumer in a new group | It read all four old events |

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| RabbitMQ did not start in time once Kafka was added | Probably the readiness check itself, see [Tests](testing.md#5-problems-with-the-tests-themselves). The first script kept no evidence | Check the port only, and print state and logs on failure |

## 9. Security and known limits

- An event can arrive twice. Each has an ID, and the consumer skips one it has seen since it started.
- Events contain no name, email or address, because every reader of the topic can see them.
- The lab broker has no login or encryption, and only one node. Production uses at least three.
- More consumers than partitions leaves some without work.

## 10. Quick revision

- Never write to a database and a broker separately and hope both work.
- Order is guaranteed per partition, so choose the key carefully.
- Save the offset after the work, not before.
