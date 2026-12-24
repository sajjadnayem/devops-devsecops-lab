# Module 02: Account App and Gateway

Milestone 2.9. Run in the Codespace on 2026-12-24 with Nginx 1.30.9. Code: [account app](../../../application/frontend/account/src/App.jsx) and [gateway configuration](../../../application/gateway/default.conf.template).

## 1. Overview

The account app is a small React site: register, sign in, see the wallet and add practice money. The gateway is the one entrance for browsers. It decides what is public.

## 2. Concepts

| Term | Meaning |
|---|---|
| Reverse proxy | A server that receives requests and passes them to the right service |
| Single-page app | The browser loads static files once, then calls APIs. After the build, no Node.js is needed |
| Allow list | Only named paths are public. Everything else under `/api/` is `404` |
| Rate limit | A maximum number of requests per address. Extra ones get `429` |

## 3. Architecture and workflow

```mermaid
flowchart LR
    B[Browser] --> G[Nginx gateway]
    G -->|"/account/"| S[Static files]
    G -->|"/api/auth/, rate limited"| I[identity]
    G -->|"/api/wallet, /api/wallet/top-ups"| W[wallet]
    G -->|everything else| U[store UI]
    G -.->|404| X["/proxy, /utility, /chaos, other /api paths"]
```

## 4. Configuration

| Setting | Why |
|---|---|
| `limit_req_zone ... rate=10r/m`, `burst=5 nodelay` | Six attempts at once, then ten a minute |
| `proxy_read_timeout 20s` | A stuck service cannot hold visitors forever |
| `proxy_set_header X-Request-ID $request_id` | Every request starts with our own ID |
| `client_max_body_size 100k` | Refuses large uploads early |
| `server_tokens off` and the security headers | Hide the version, block framing and content sniffing |

Environment variables: `GATEWAY_PORT`, `WEB_ROOT`, `IDENTITY_ADDRESS`, `WALLET_ADDRESS`, `UI_ADDRESS`. The Nginx image fills them in when it starts.

## 5. Commands

See the [quick reference](../../quick-reference/gateway-logs-tests.md).

## 6. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| Nginx refused the configuration | A pattern containing `;` was not in quotes | Quote it |
| `/proxy;x/orders` could slip past a simple `/proxy/` rule | Java servers ignore the part after `;` | The rule also matches `;` |
| The check said the rate limit did not work | `set -o pipefail` with `grep -q`: grep stops at the first match, and the command before it then fails | Count with `grep -c`. The limit had worked |

## 7. Security and known limits

- **The store's own port still shows `/proxy/orders`**, which lists every order with its address. Keep that port private. Only the gateway should be public.
- The token is kept in memory only. Reloading the page signs the customer out, but an injected script finds nothing in browser storage.
- The store uses a random customer ID, not the signed-in account. The two are not connected yet.
- The page has no order history, because orders does not check who is asking.
- No HTTPS yet. It comes with the load balancer and Cloudflare.
- Behind another proxy, the gateway would see one address for everybody, and so limit them together. The real address must be configured then.

## 8. Quick revision

- One public entrance, with an allow list.
- In Nginx, `add_header` inside a location replaces the outer list, so repeat the headers.
