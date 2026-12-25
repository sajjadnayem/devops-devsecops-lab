# Module 02: Identity Service

Milestone 2.3. Built and run in the Codespace on 2026-12-24. Code: [application/services/identity](../../../application/services/identity/README.md).

## 1. Overview

The store has no sign-in, so anyone can act as any customer (threat T2 in the [threat model](../01-project-foundation/threat-model.md)). This service registers customers, signs them in and gives them a signed token. Other services will check that token.

The store pages do not use it yet. The wallet comes first, in milestone 2.5, and the sign-in page comes in 2.9.

## 2. Concepts

| Term | Meaning |
|---|---|
| Authentication | Who are you? Failure is `401` |
| Authorization | Are you allowed to do this? Failure is `403` |
| Password hash | A one-way result of a password. The password itself is never stored |
| Salt | A random value for each user, so equal passwords get different hashes |
| JWT | A signed text with claims about a user. Anyone can read it. Nobody can change it unnoticed |
| Claim | One fact in a token, such as `sub`, `role` or `exp` |
| JWKS | A standard format for publishing public keys |

## 3. Architecture

```mermaid
flowchart LR
    C[Customer] -->|email and password| I[identity :8087]
    I -->|signed token| C
    I --> P[(PostgreSQL)]
    K[Private key file] --> I
    C -->|token| W[Another service]
    W -.->|gets the public key| I
```

Identity signs with a private key (ES256), and other services check with the public key. With one shared secret, every service that can check a token could also forge one.

## 4. Workflow

```mermaid
sequenceDiagram
    participant C as Customer
    participant S as Service
    C->>S: Request with token
    alt Missing, changed, forged or expired
        S-->>C: 401
    else Valid, but the role is not allowed
        S-->>C: 403
    else Valid and allowed
        S-->>C: 200
    end
```

## 5. Configuration

All settings are in the [service README](../../../application/services/identity/README.md). What operations needs to know:

- The database endpoint, database password and key file have no default. The service does not start without them.
- `/health/live` means the program runs. `/health/ready` also checks the database.
- Migrations are a separate command. Starting the service never changes tables.
- On `SIGTERM`, running requests get up to 10 seconds to finish.
- Each password check uses 19 MiB, and at most four run at once.

## 6. Commands

See the [quick reference](../../quick-reference/identity-service.md).

## 7. What the tests showed

In the Codespace:

| Test | Result |
|---|---|
| Two users with the same password | Different hashes, because the salts differ |
| Wrong password, and unknown email | The same `401` answer |
| Customer's real token on the admin page | `403` |
| Token edited to say `admin` | `401`. The signature no longer matched |
| Alice made admin in the database | Her old token stayed `customer`. A new sign-in gave `admin` |

By Claude, against a temporary PostgreSQL: unsigned tokens, tokens signed with another key, expired tokens and tokens for another system all got `401`. With the database stopped, sign-in and readiness returned `503` in about 2 seconds.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| Sign-in worked, but every page answered `401`. Health was green | Exercise: the token lifetime was set to 0, so tokens expired at once. The log said `ExpiredSignatureError` | Remove the setting. The service now refuses values outside 1 to 60 minutes |
| A rejected password was repeated in the error reply | The framework returns invalid input by default | Our own error reply, without the value |

**How the fault was diagnosed:** sign-in worked, so the password and database were fine. The log gave the reason for each rejection, which pointed to the lifetime setting.

## 9. Security

- Keep the signing key outside the repository, readable only by its owner. Whoever has it can become any user.
- Treat a token like a temporary password. Do not paste or log it.
- The service never takes the signing algorithm from the token, so an unsigned token is refused.
- Users cannot choose their own role when they register.

Known limits:

| Limit | Plan |
|---|---|
| A token stays valid until it expires, even if the role is removed | Short lifetime. Sensitive actions can also check the database |
| No limit on sign-in attempts | 12.6 and 16.6 |
| Registration reveals that an email is already used | Accepted for the lab |
| One signing key, with no way to change it smoothly | Module 11, secret management |
| `identity_user` was a database superuser in the first lab | Solved in 3.8: Compose gives each service its own limited login |

## 10. Quick revision

- `401`: I do not know who you are. `403`: I know you, and the answer is no.
- A JWT is signed, not encrypted. Never put secrets in it.
- The role in a token is as old as the token.
- Green health checks do not prove that customers can use the site. Test a real sign-in too.
- Fail at startup when a setting is wrong.
