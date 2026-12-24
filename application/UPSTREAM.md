# Imported code

The store services come from the AWS Retail Store sample.

| | |
|---|---|
| Source | [aws-containers/retail-store-sample-app](https://github.com/aws-containers/retail-store-sample-app) |
| Commit | `d7a380b843e0759e58754f74188ea18252a51415` (tag `v1.6.3`) |
| Imported | 2026-12-23 |
| Licence | MIT-0, see [services/LICENSE](services/LICENSE). Each service lists its dependencies' licences in `ATTRIBUTION.md` |

Do not update this commit without a decision to do so.

## What was imported

| Folder in `services/` | Contents |
|---|---|
| `catalog`, `cart`, `orders`, `checkout`, `ui` | Source, tests, build files, API descriptions |
| `recommendations` | API description only. Used by an optional code generator in `ui`, not by a normal build |
| `misc` | Java style rules for an optional check in the three Java services |

The files were unchanged at import: all 372 had the same Git hash and file mode as the original commit.

## What was left out

- Dockerfiles, `.dockerignore`, Compose files, Helm charts and Terraform. We write our own.
- Maintenance scripts and Nx `project.json` files, which belong to the original repository's tooling.
- `checkout/.env`, which held one unused test value.
- The end-to-end tests and load generator.

The imported README files still mention some of these, such as `docker compose up`. Those instructions do not work here.

## Our changes

List every change to an imported service here.

| Service | Change | Milestone |
|---|---|---|
| `checkout` | Time limit on calls to orders: `504` when it passes, `502` when the call fails. Before, checkout set no limit and errors became `500` | 2.4 |
| `checkout`, `orders` | Each checkout has an idempotency key, sent as the `Idempotency-Key` header. Orders saves one order per key, using a new column and unique index (`V2__Idempotency_key.sql`) | 2.4 |
| `checkout` | Retries with growing, random waits, and a circuit breaker for calls to orders | 2.4 |
| `checkout` | Charges the wallet before creating an order, and refunds if orders refuses. Takes prices from catalog. Both are off without an endpoint | 2.5, 2.6 |
| `checkout` | Redis: checkouts expire, prices are cached, and commands fail fast. Missing address or email is `400` before any payment | 2.6 |
| `orders` | Removed the non-durable queue that nothing read. RabbitMQ 4.3 and later refuse to create it | 2.7 |
| `orders` | Outbox table and a relay that sends order events to Kafka. Off without a broker address | 2.8 |
| `checkout`, `orders` | Request ID in logs and in calls to other services. Stricter input checks. `checkout` also has JSON logs and feature flags | 2.10 |
| `orders` | No longer prints orders, with customers' addresses, to the log | 2.10 |
| `checkout`, `orders` | Fixed: the unit price was not sent, and the product ID was overwritten by the item's position (`V4__Item_position.sql`) | 2.11 |
| `checkout` | `yarn test` runs the tests. Before, it did nothing | 2.11 |
