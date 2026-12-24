# Module 02: Tests

Milestone 2.11. Run in the Codespace on 2026-12-24. Scripts: [run-tests.sh](../../../scripts/labs/run-tests.sh) and [module-02-check.sh](../../../scripts/labs/module-02-check.sh).

## 1. Kinds of test

| Kind | Question it answers | Here |
|---|---|---|
| Unit | Does this piece work alone? | Circuit breaker, message handling |
| Integration | Does it work with its real database? | Wallet and identity with PostgreSQL |
| Contract | Do two services agree on their messages? | [Files in contracts/](../../../application/contracts/) |
| End to end | Does the whole system work? | `module-02-check.sh` |

## 2. How a contract test works

```mermaid
flowchart LR
    F[checkout-orders.json] --> C[checkout test: do I send this?]
    F --> O[orders test: do I accept this?]
```

Both sides test against the same file. If one side changes its format, its own test fails before anything is deployed.

## 3. Results

| Suite | Result |
|---|---|
| identity, wallet, notification, fraud | Passed |
| checkout, catalog, orders, ui | Passed |
| cart | Passed after the fix below |
| Whole system | 36 of 37 passed. The last one, the sign-in rate limit, failed because of the check itself. After the fix it passed against a real Nginx with the same configuration. The full script was not run again |

## 4. Bugs the tests found

| Bug | Fix |
|---|---|
| Checkout did not send the unit price to orders | Sent, and part of the contract |
| Orders replaced the product ID with the item's position | Own column for the position (`V4__Item_position.sql`). Older rows cannot be repaired |

## 5. Problems with the tests themselves

| Problem | Cause | Fix |
|---|---|---|
| Cart's DynamoDB test failed | Most likely, the AWS library found no credentials, even for a local container. The test passed once it had some | Made-up values, for this test only |
| RabbitMQ sometimes stopped at startup with `.erlang.cookie: eacces` | The readiness check ran a RabbitMQ tool as root before the server was up, and created its cookie file as root | Check the port only |
| A working rate limit was reported as broken | `pipefail` with `grep -q` | `grep -c` |

## 6. Known problems, not fixed

- Catalog's health check does not look at its database. When the database is down, it answers `404` and shows the database address.
- Cart with DynamoDB always stores quantity 1 for a new item, and `CREATE_TABLE=true` deletes existing data at startup.
- The account app has no automatic tests. Only its build, its page and the API paths behind it were checked.

## 7. Quick revision

- Many fast tests, few slow ones.
- A failing test can be wrong too. Read the evidence before changing the application.
