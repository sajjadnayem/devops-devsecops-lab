# Module 02: Wallet Service

Milestone 2.5. Run in the Codespace on 2026-12-24. Code: [application/services/wallet](../../../application/services/wallet/README.md).

## 1. Overview

Checkout now takes a simulated payment before it creates an order. The wallet keeps every movement of money in a double-entry ledger.

## 2. Concepts

| Term | Meaning |
|---|---|
| Ledger | A list of money movements. The balance is the sum of the list, not a stored number |
| Double entry | Each movement is written twice: out of one account, into another. The two add up to zero |
| Append-only | Old lines never change. A mistake is corrected with a new line |
| Row lock | Payments from one wallet wait for each other, so the same money cannot be spent twice |
| Compensation | Undoing an earlier step with a new one. Here, a refund |

## 3. Architecture

```mermaid
flowchart LR
    K[checkout] -->|service key| W[wallet :8086]
    C[Customer] -->|token| W
    W -.->|public key| I[identity]
    W --> P[(PostgreSQL)]
```

## 4. Workflow

```mermaid
sequenceDiagram
    participant K as checkout
    participant W as wallet
    participant O as orders
    K->>W: Charge, key A
    W-->>K: Paid, or 402
    K->>O: Create order, key A
    alt Order saved
        O-->>K: Order ID
    else Orders refuses (4xx)
        K->>W: Refund, key A
    else No answer
        Note over K: Keep the payment. Submitting again finishes the same purchase
    end
```

After a timeout the order may exist, so an automatic refund could give the goods away for free.

## 5. Configuration

All settings are in the [service README](../../../application/services/wallet/README.md). What operations needs to know:

- The wallet and checkout must have the same service key. A wrong one gives `401` in the wallet log and `502` to the customer.
- Without `RETAIL_CHECKOUT_ENDPOINTS_WALLET`, checkout charges nobody and logs a warning at startup.
- Migrations are a separate command, as in identity.

## 6. Commands

See [Wallet, Redis and RabbitMQ](../../quick-reference/wallet-redis-rabbitmq.md).

## 7. What the tests showed

| Test | Result |
|---|---|
| Submit with a timeout, then submit again | One order and one payment |
| Not enough money | `402`, and no order |
| Eight payments at once from a wallet that can afford three | Three paid, five refused |
| Change or delete a ledger line in SQL | Refused by the database |

The first two ran in the Codespace. The others are automatic tests, run by Claude.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| Every payment check failed with `402` | The test wallet had 10000, and the product cost 10015 with shipping and tax | More money in the test. The wallet was right |

One wrong assumption caused eleven failed checks. Look for the first failure before you look at the rest.

## 9. Security and known limits

- Customers use their token. Checkout uses a service key, because it acts for every customer. Mutual TLS replaces the key in 11.12.
- The database refuses changes to the ledger. A superuser can still remove that protection, so the service must not be one.
- If a customer never submits again after a timeout, they may have paid without an order. A real shop compares payments with orders every day.
- The store pages use their own random customer ID. The account page connects to the wallet in 2.9.

## 10. Quick revision

- Never store a balance that you can calculate.
- Charge first, then order. Refund only when the answer is a clear no.
- Let the database enforce rules about money.
