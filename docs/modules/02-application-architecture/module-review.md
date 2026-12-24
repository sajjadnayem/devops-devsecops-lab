# Module 02: Review

Milestone 2.12. Prepared on 2026-12-24.

## 1. One order through every component

```mermaid
sequenceDiagram
    participant C as Checkout
    participant R as Redis
    participant P as Catalog
    participant W as Wallet
    participant O as Orders
    participant Q as RabbitMQ
    participant K as Kafka
    C->>P: Price of each product, unless cached in Redis
    C->>R: Save the checkout, expires after an hour
    Note over C: Customer presses Submit
    C->>W: Charge, with an idempotency key
    C->>O: Create the order, same rule
    O->>O: Save order and outbox event together
    O->>Q: Send the confirmation job
    O-->>C: Order ID
    Q->>Q: Notification worker sends the confirmation
    O->>K: Relay sends the event
    K->>K: Fraud consumer checks it
```

The customer waits for the wallet and orders only. Confirmation and fraud check happen afterwards. The real log lines are in [Logs and request IDs](logs-and-request-ids.md#3-how-the-id-travels).

## 2. What happens when a part fails

| This fails | The customer sees | Afterwards |
|---|---|---|
| Orders is slow | `504` after the time limit | Submitting again gives the same order, paid once |
| Orders refuses the order | An error | The payment is refunded |
| Wallet or catalog is down | An error, no order | Submit again later |
| Kafka is down | Nothing, submit works | The event waits in the outbox |
| Notification worker is down | Nothing, submit works | The job waits in its queue |

## 3. Main lessons

1. A timeout does not say whether the work was done. Only an idempotency key makes a retry safe.
2. Money is never changed, only added to the ledger. A refund is a new entry.
3. Jobs go to RabbitMQ, facts go to Kafka.
4. Save the event with the data. Send it later.
5. Only named paths are public.
6. One request ID turns many logs into one story.

## 4. What later modules need to know

| Component | Port variable | Needs | Health |
|---|---|---|---|
| identity | `PORT` | PostgreSQL, signing key file, migration before start | `/health/ready` |
| wallet | `PORT` | PostgreSQL, service key, identity address, migration before start | `/health/ready` |
| catalog | `PORT` | MariaDB, or memory | `/health` |
| orders | `PORT` | PostgreSQL or memory, RabbitMQ, Kafka. Migrates itself | `/actuator/health` |
| checkout | `PORT` | Redis, orders, wallet, catalog | `/health` |
| notification, fraud | none | RabbitMQ or Kafka | No HTTP. Watch the process and its queue or lag |
| cart, ui | `PORT` | See [Running the store](running-the-store.md) and [Connecting databases](connecting-databases.md) | `/actuator/health` |
| gateway | `GATEWAY_PORT` | Addresses of identity, wallet and UI | `/gateway-health` |

## 5. Open points

- [Known problems in catalog and cart](testing.md#6-known-problems-not-fixed) and [limits of the gateway](account-app-and-gateway.md#7-security-and-known-limits).
- A payment can stay without an order when orders times out and the customer never submits again. Production would add a job that finds these.
- Learned at a fast pace, by the learner's decision: Claude wrote and tested the code, and the knowledge checks were skipped. Module 03 returns to the normal way of working.
