# Calls Between Services

Start orders and checkout first: [Run the store](run-the-store.md). Then, in another terminal:

**Place an order**

```bash
curl -s -X POST localhost:8085/checkout/alice/update -H 'Content-Type: application/json' \
  -d '{"items":[{"id":"p1","name":"Watch","quantity":1,"price":100}],
       "shippingAddress":{"firstName":"Alice","lastName":"Lee","address1":"1 Main St",
       "city":"Dhaka","state":"DH","zip":"1000","email":"alice@example.com"},
       "deliveryOptionToken":"priority-mail"}'
curl -s -w '\n%{http_code} in %{time_total}s\n' -X POST localhost:8085/checkout/alice/submit
curl -s localhost:8083/orders | jq length    # orders saved
```

**Break orders, and repair it**

```bash
curl -X POST localhost:8083/chaos/latency/8000     # slow, in milliseconds
curl -X DELETE localhost:8083/chaos/latency
curl -X POST localhost:8083/chaos/status/503       # failing
curl -X DELETE localhost:8083/chaos/status
```

**Run the tests** from the top folder of the repository

```bash
(cd application/services/checkout && yarn jest)
(cd application/services/orders && ./mvnw test -Dtest=OrderServiceIdempotencyTests)
```

**Remember:** after `504`, the order may exist. Submitting the same checkout again is safe.

More detail: [Calls between services](../modules/02-application-architecture/service-calls.md)
