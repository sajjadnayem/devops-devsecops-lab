# Wallet, Redis and RabbitMQ

**Test everything together.** Starts the services, databases and brokers, checks them and cleans up:

```bash
bash scripts/labs/module-02-check.sh
```

**Wallet**, with a token from [Identity service](identity-service.md)

```bash
curl -s -H "Authorization: Bearer $TOKEN" localhost:8086/wallet | jq
curl -s -X POST localhost:8086/wallet/top-ups -H "Authorization: Bearer $TOKEN" \
  -H "Idempotency-Key: $(uuidgen)" -H 'Content-Type: application/json' -d '{"amount":500}'
```

**Redis.** Replace `redis` with the container name.

```bash
docker exec redis redis-cli --scan --pattern 'checkout:*'   # unfinished checkouts
docker exec redis redis-cli TTL checkout:alice              # seconds left
docker exec redis redis-cli DEL price:PRODUCT_ID            # forget a cached price
```

**RabbitMQ.** Replace `rabbitmq` with the container name.

```bash
docker exec rabbitmq rabbitmqctl list_queues name messages consumers
```

| You see | It usually means |
|---|---|
| Submit answers `402` | Not enough money in the wallet |
| Submit answers `502`, and the wallet log says `wrong or missing service key` | Checkout and wallet have different keys |
| Messages grow in `notifications`, no consumers | The worker is not running |
| Messages in `notifications.dead` | Read the `x-reason` header and the worker log |

More detail: [Wallet](../modules/02-application-architecture/wallet-service.md), [Redis](../modules/02-application-architecture/redis.md), [RabbitMQ](../modules/02-application-architecture/rabbitmq.md)
