# Module 02: Running the Store

Milestone 2.1. Imported and run in the Codespace on 2026-12-23, with in-memory storage. Origin and licence of the code: [UPSTREAM.md](../../../application/UPSTREAM.md).

## 1. Overview

Five services run as separate programs in one Codespace. An order placed in the browser reached the `orders` service, which proves they are connected.

## 2. Concepts

| Term | Meaning |
|---|---|
| Microservice | A small program that owns one job and its own data |
| Environment variable | A setting given to a program when it starts |
| In-memory storage | Data kept inside the program. A restart loses it |
| Mock | A built-in fake that replaces a real service |
| Health check | An address that reports whether a program is running |
| Graceful shutdown | Finishing current requests before stopping |

## 3. Architecture

```mermaid
flowchart LR
    B[Browser] --> UI[ui :8080]
    UI --> CA[catalog :8081]
    UI --> CT[cart :8082]
    UI --> CH[checkout :8085]
    CH --> OR[orders :8083]
```

## 4. How an order travels

```mermaid
sequenceDiagram
    participant B as Browser
    participant U as ui
    participant A as catalog
    participant C as cart
    participant K as checkout
    participant O as orders
    B->>U: Add product
    U->>A: Get product and price
    U->>C: Save item
    B->>U: Address, delivery, payment
    U->>K: Update checkout
    U->>K: Submit
    K->>O: Create order
    O-->>K: Order ID
    K-->>U: Submitted
    U-->>B: Confirmation page
```

Adding to the cart does not create an order. Only the last step does.

## 5. Configuration

| Service | Language | Port | Health check |
|---|---|---|---|
| ui | Java 21 | 8080 | `/actuator/health` |
| catalog | Go | 8081 | `/health` |
| cart | Java 21 | 8082 | `/actuator/health` |
| orders | Java 21 | 8083 | `/actuator/health` |
| checkout | Node.js | 8085 | `/health` |

- `PORT` sets the port. Every service uses 8080 if it is missing.
- `RETAIL_UI_ENDPOINTS_CATALOG`, `_CARTS`, `_ORDERS` and `_CHECKOUT` tell `ui` where the others are.
- `RETAIL_CHECKOUT_ENDPOINTS_ORDERS` tells `checkout` where `orders` is.
- Without its address, catalog, cart, checkout or orders can be replaced by a mock, with no error.

## 6. Commands

The start and test commands are in the [quick reference](../../quick-reference/run-the-store.md).

## 7. Implementation notes

- The Codespace starts with Java 25. The store targets Java 21, so we switched with `sdk default java 21.0.13.0+2-ms`. **To do:** record this in the dev container, because a new Codespace would start with 25 again.
- First starts are slow because libraries are downloaded and compiled. Later starts use a cache.
- Memory in use was 4.2 GB of 7.8 GB before opening the store, including VS Code and the Maven processes. There is no swap.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `Couldn't connect` on 8081 | `go run` was still downloading, so the port was not open | Wait. Check with `ss -ltn` |
| Store link gave 404 | Port forwarding. The store answered 200 inside the Codespace | Open the port again from the Ports tab or through VS Code |
| `/orders` stayed empty | The order was not finished, only added to the cart | Complete the checkout |

**Method that worked:** test from the inside outwards. Ask the service directly, then the layer in front of it.

### Bugs found in the imported code

Not fixed yet. Proposed for milestone 2.11, after a test has caught them.

| Seen in the order | Cause |
|---|---|
| `unitCost` is 0 | `checkout` sends `price`, but `orders` expects `unitCost` |
| `productId` is 0 | `orders` stores the item's position in the list in the `product_id` column |

### Fault exercise

The fault switch at `/chaos/status/503` makes one service refuse business requests while its health check stays green. After clearing it, all four services answered normally. Which service was hit was not recorded.

## 9. Security

- `cart` accepted a price of 1 for a product that costs 10000. This is threat T1 in the [threat model](../01-project-foundation/threat-model.md). `ui` looks the price up in `catalog`, so the risk is a caller who reaches `cart` or `checkout` directly.
- The `/chaos` addresses and `/utility/panic` have no sign-in. Keep forwarded ports private.
- Use made-up details in the store.

## 10. Quick revision

- Healthy means running. It does not mean connected or correct.
- A working page does not prove that real services are behind it.
- Refused means nothing is listening. Timeout means no answer. 5xx means the program is running but failing.
- `/proc/<id>/environ` shows the settings a program really received.
- Never trust a price sent by the caller.
