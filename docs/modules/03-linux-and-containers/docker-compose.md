# Module 03: The Full Store in Docker Compose

Milestone 3.8. Built and tested in the Codespace on 2026-12-25.

## 1. Overview

One file, `application/compose.yaml`, describes the whole store: 16 containers that keep running and 3 one-time jobs. One command starts them in the right order, and `docker compose down` removes them without losing data.

## 2. Concepts

| Term | Meaning |
|---|---|
| Service | One kind of container, with its settings |
| Health check | A command that Docker runs inside the container to see if it works |
| `depends_on` with a condition | What must be started, healthy or finished first |
| One-time job | A container that does one task and exits with 0, such as a migration |
| Profile | A group of services that starts only when it is switched on |
| Memory limit | The most a container may use. At the limit, the kernel stops it (exit code 137) |

## 3. Architecture and workflow

```mermaid
flowchart LR
    B[Browser] -->|127.0.0.1:8080| G[gateway]
    subgraph app [network: app]
      G --> UI[ui]
      G --> ID[identity]
      G --> W[wallet]
      UI --> CAT[catalog]
      UI --> CART[cart]
      UI --> CO[checkout]
      CO --> W
      CO --> CAT
      CO --> O[orders]
      W --> ID
    end
    subgraph data [network: data, internal]
      PG[(postgres)]
      MD[(mariadb)]
      DY[(dynamodb)]
      RE[(redis)]
      subgraph events [profile: events]
        RMQ[rabbitmq] --> N[notification]
        K[kafka] --> F[fraud]
      end
    end
    ID --> PG
    W --> PG
    O --> PG
    CAT --> MD
    CART --> DY
    CO --> RE
    O --> RMQ
    O --> K
```

Startup order for one service: `postgres` is healthy, then `identity-migrate` finishes, then `identity` starts.

## 4. Configuration

| File in `application/` | Purpose |
|---|---|
| `compose.yaml` | The whole store |
| `docker/python.Dockerfile` | identity, wallet, notification and fraud |
| `docker/java.Dockerfile` | cart, orders and ui |
| `docker/checkout.Dockerfile`, `docker/gateway.Dockerfile` | One image each. The gateway image contains the account app |
| `docker/postgres-init.sh` | One login and one database for identity, wallet and orders |
| `.env` | Random passwords and the profile switch. Never committed |

The profile needs three lines in `.env`, and they belong together:

```text
COMPOSE_PROFILES=events
ORDERS_MESSAGING=rabbitmq
ORDERS_KAFKA_BROKERS=kafka:9092
```

To switch it off, run `docker compose down` first, and then remove the three lines.

## 5. Commands

See [Docker Compose](../../quick-reference/docker-compose.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| `/home`, `/catalog`, `/account/` through the gateway | `200` |
| `/topology`, `/actuator/health` through the gateway | `404`, blocked |
| One order for 35 | `201`, and the balance went from 100000 to 99965 |
| `down`, then `up` | The order and the balance were still there. Everything was healthy after 68 seconds |
| One request ID | Found in the logs of checkout, wallet, orders, notification and fraud |
| Order while the notification worker was stopped | `201`. The confirmation was sent after the worker came back |

**Memory**, measured shortly after the start, without load:

| Group | Used |
|---|---|
| Store services, their databases, gateway | about 1.06 GB |
| identity, wallet, RabbitMQ, Kafka and both workers | about 0.69 GB |
| **Total** | **about 1.75 GB**, with limits that add up to about 4.4 GB |

Kafka (356 MB), orders (271 MB), ui (220 MB) and cart (208 MB) use the most: all four run on Java. The gateway needs 4 MB and catalog, written in Go, 8 MB.

## 7. Implementation notes

- **Only the gateway has a published port**, and only on `127.0.0.1`. The `data` network is `internal`, so nothing on it alone can reach the internet.
- **`${NAME:?message}`** stops Compose with a clear message when a password is missing.
- **`restart: true`** on the gateway's dependencies: nginx looks up addresses only when it starts. A recreated service has a new address, and nginx would answer 502.
- **`stop_grace_period`** is longer than the time each service allows for running requests. See [Linux core](linux-core.md).
- **`hostname: rabbitmq`** is fixed, because RabbitMQ names its data folder after it.
- **`KAFKA_ADVERTISED_LISTENERS`** is `kafka:9092`. With `localhost`, each client would try to reach itself.
- **Catalog has no health check.** Its image has no shell or curl. Kubernetes will check it from outside.
- **The workers have no health check.** They have no port. If one crashes, Docker starts it again.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `mariadb` was read as part of `wallet`, and `mariadb-data` as part of `postgres-data` | Two extra spaces. In YAML, indentation decides what belongs to what | Same indentation as the other services |
| The editor showed "unused anchor", although it was used | Probably a result of the same mistake | Gone once the file is valid. `docker compose config -q` is the real check |

## 9. Security and known limits

- Every container has its own memory limit, and each service has its own database login. `postgres-init.sh` also stops one service from connecting to another's database.
- The signing key is mounted as a file with mode 600. Identity runs as user 1000, who owns it.
- The passwords in `.env` are visible with `docker inspect`. Module 11 replaces this with a secret manager.
- Traffic between containers is not encrypted.
- Redis and DynamoDB have no volume. A restart empties unfinished checkouts and carts.
- PostgreSQL, MariaDB and RabbitMQ use the passwords only when their volume is created. A new `.env` would lock us out.
- Compose runs on one machine. If the machine stops, the store stops. Kubernetes solves that later.

## 10. Quick revision

- Started does not mean ready. Use a health check with `condition: service_healthy`.
- `docker compose down` keeps named volumes. `down -v` deletes them.
- Containers reach each other by service name. `localhost` is the container itself.
- A durable queue keeps a job while its worker is away.
