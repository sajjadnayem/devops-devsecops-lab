# Module 02: Connecting Real Databases

Milestone 2.2. Done in the Codespace on 2026-12-23 and 24. Each service ran alone with its own database, to save memory. `checkout` gets Redis in milestone 2.6.

## 1. Overview

Three services moved from in-memory storage to real databases. We then restarted services, deleted a database container and stopped a database, to see what survives and what each service reports.

## 2. Concepts

| Term | Meaning |
|---|---|
| Image | A packaged program, such as `postgres:17.12` |
| Container | A running copy of an image. It can be replaced |
| Volume | Storage that outlives the container |
| Migration | A step that creates or changes database tables |
| Flyway | A tool that runs numbered SQL files once each, in order, and records them |
| Key-value database | Finds items by a key or an index, without joins |
| Connection pool | Database connections kept open and shared between requests |

## 3. Architecture

```mermaid
flowchart LR
    CA[catalog :8081] --> M[(MariaDB :3306)]
    OR[orders :8083] --> P[(PostgreSQL :5432)]
    CT[cart :8082] --> D[(DynamoDB Local :8000)]
```

The code decides the database type. Catalog has a MySQL driver, and MariaDB speaks the same protocol. PostgreSQL would need a code change.

## 4. How the tables are created

| Service | Created by | Runs | History kept |
|---|---|---|---|
| catalog | AutoMigrate in the Go code | At every start | No |
| orders | Flyway, from `V1__Initial.sql` | Once per version | Yes, in `flyway_schema_history` |
| cart | The app, if `CREATE_TABLE=true` | At every start. **It deletes the table first** | No |

Never edit a Flyway migration that has already run. Add `V2__...sql` instead.

## 5. Configuration

| Service | Variables | Defaults to know |
|---|---|---|
| catalog | `RETAIL_CATALOG_PERSISTENCE_PROVIDER=mysql`, `_ENDPOINT`, `_DB_NAME`, `_USER`, `_PASSWORD` | Name `catalogdb`, user `catalog_user`. No default for endpoint or password |
| orders | `RETAIL_ORDERS_PERSISTENCE_PROVIDER=postgres`, `_ENDPOINT`, `_NAME`, `_USERNAME`, `_PASSWORD` | No defaults for the last four |
| cart | `RETAIL_CART_PERSISTENCE_PROVIDER=dynamodb`, `RETAIL_CART_PERSISTENCE_DYNAMODB_ENDPOINT`, `_TABLE_NAME`, `_CREATE_TABLE` | Table `Items`, create table `false` |

The provider defaults to `in-memory` in all three. The orders README calls its provider setting `RETAIL_CHECKOUT_PERSISTENCE_PROVIDER`, which is wrong.

| Image | Why this version |
|---|---|
| `mariadb:12.3.4` | Long-term support until June 2029 |
| `postgres:17.12` | Supported until November 2029. The app's Flyway (11.7.2) is older than PostgreSQL 18 |
| `amazon/dynamodb-local:3.3.2` | Newest release when we ran it |

## 6. Commands

See the [quick reference](../../quick-reference/service-databases.md).

## 7. What the tests showed

| Test | Result |
|---|---|
| Change a price in MariaDB, restart catalog | The new price stayed |
| Delete the MariaDB container, start a new one on the same volume | The new price stayed. Catalog reconnected without a restart |
| Save an order, restart orders | The order stayed. Flyway did not run again |
| Restart cart with `CREATE_TABLE=true` | The cart was emptied |
| Restart cart with `CREATE_TABLE=false` | The cart stayed |

Counting catalog's products would not have proved anything. At every start, catalog adds back any product that is missing. The test needed a change that existed only in the database.

### When the database is down

| | catalog | orders |
|---|---|---|
| Health check | 200, wrong | 503, correct |
| Data request | 404, misleading | 500 |
| Time to answer | Not measured | 30 seconds |

The 30 seconds is the default wait of the connection pool, HikariCP. Timeouts are the subject of milestone 2.4.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `No such container` | `docker run` had not been run | Check with `docker ps -a`, which also lists stopped containers |
| The database password was empty | The variable was not set in that terminal | Set it, and start the service from the same terminal |
| The cart was empty after a restart | `CREATE_TABLE=true` deletes the table at startup | Create the table once, then use `false` |

### How the empty cart was diagnosed

1. The database container had not restarted, so it had not lost its memory.
2. The table existed but was empty, so something had recreated or cleared it.
3. Only cart had restarted, so we read its startup code.

### Bugs found in the imported code

Not fixed yet. Proposed for milestone 2.11, after a test has caught them. Earlier ones are in [Running the store](running-the-store.md).

| Service | Bug | Effect |
|---|---|---|
| catalog | The health check ignores the database | Traffic keeps going to a broken service |
| catalog | Returns 404 when the database is unreachable | Alerts on 5xx errors stay silent |
| catalog | The error message contains the database address | Internal details reach the caller |
| orders | Stores the item's position as `product_id` | The product bought is lost. The first API reply still looks correct |
| cart | With DynamoDB, a new item is always stored with quantity 1 | A customer who adds two gets one |
| cart | `CREATE_TABLE=true` deletes existing data | Every restart empties all carts |

## 9. Security

- Database ports were opened on `127.0.0.1` only.
- Passwords were random and kept in a terminal variable, never in a file.
- `docker inspect` still shows a container's environment variables, including passwords. Module 11 covers proper secret storage.
- `POSTGRES_USER` creates a superuser. A production service needs an account with fewer rights.
- DynamoDB Local accepts any keys. Use made-up ones, never real AWS keys.
- A service should not have permission to delete its own table.

## 10. Quick revision

- Containers are replaceable. Data in a volume is not.
- Data can be lost in three ways: it was only in memory, the volume was missing or wrong, or the program deleted it.
- A successful response does not prove the data was stored correctly. Read it back.
- Database settings such as `MARIADB_PASSWORD` only work while the volume is empty.
- When the documentation and the code disagree, trust the code and check what is running.
- A setting's name can mislead. Read what it does before using it in production.
