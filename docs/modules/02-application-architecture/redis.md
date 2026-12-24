# Module 02: Redis

Milestone 2.6. Run in the Codespace on 2026-12-24. Code: [PriceService.ts](../../../application/services/checkout/src/checkout/catalog/PriceService.ts) and [RedisCheckoutRepository.ts](../../../application/services/checkout/src/checkout/repositories/RedisCheckoutRepository.ts).

## 1. Overview

Checkout keeps unfinished checkouts in Redis, so they survive a restart of checkout and are shared by all its copies. It also caches product prices there.

## 2. Concepts

| Term | Meaning |
|---|---|
| Redis | A very fast store of keys and values, kept in memory |
| TTL | Time to live. Redis deletes the key when it ends |
| Cache-aside | Look in the cache. If it is not there, ask the real source and store the answer |
| Cache invalidation | Removing a cached value because the real one changed |

## 3. Architecture and workflow

```mermaid
flowchart LR
    K[checkout] --> R{Price in Redis?}
    R -->|yes| U[Use it]
    R -->|no| C[Ask catalog]
    C --> S[Store it for 60 s]
    S --> U
```

| Key | Holds | TTL |
|---|---|---|
| `checkout:<customer>` | An unfinished checkout | 1 hour |
| `price:<product>` | One price | 60 seconds |

## 4. Configuration

| Checkout variable | Default |
|---|---|
| `RETAIL_CHECKOUT_PERSISTENCE_PROVIDER` | `in-memory`. Use `redis` |
| `RETAIL_CHECKOUT_PERSISTENCE_REDIS_URL` | None |
| `RETAIL_CHECKOUT_PERSISTENCE_REDIS_TTL_SECONDS` | `3600` |
| `RETAIL_CHECKOUT_ENDPOINTS_CATALOG` | None. Prices are not checked |
| `RETAIL_CHECKOUT_CATALOG_CACHE_SECONDS` | `60` |

## 5. Commands

See [Wallet, Redis and RabbitMQ](../../quick-reference/wallet-redis-rabbitmq.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| Send a price of 1 for a product | Checkout used the catalog price |
| Look in Redis afterwards | The price was cached, and the checkout had a TTL |
| Redis and catalog both down (by Claude) | `503` and `502` in about a second, not a long wait |

## 7. When Redis is down

- **Cached prices:** checkout asks catalog instead. A cache should only save time.
- **Checkouts:** the customer gets `503`. Here Redis is the only store, not a cache.

## 8. Security and known limits

- Before this milestone, checkout trusted the price in the request. Anyone who could reach it could choose their own price.
- A changed price can be up to 60 seconds old. To apply it at once, delete the key.
- Redis has no password in the lab. It must never be reachable from outside.

## 9. Quick revision

- Give every key a TTL unless you have a reason not to.
- A longer TTL means less load and older data.
- Ask of every use of Redis: is it a cache, or the only copy?
