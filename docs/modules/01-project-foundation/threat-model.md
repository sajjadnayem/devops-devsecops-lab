# Module 01: First Threat Model

Milestone 1.7. Written on 2026-12-23, before any application code exists. It is based on the design in [architecture.md](architecture.md), so it describes risks to plan for, not flaws found in running code. We update it in milestone 11.1.

## 1. What a threat model is

A threat model answers four questions:

1. What are we building?
2. What can go wrong?
3. What will we do about it?
4. Did we do a good job?

Doing this early is cheap. Changing a design is easier than changing a running system.

## 2. What we are building

A **trust boundary** is a place where data moves between parts that trust each other differently. Every arrow that crosses one needs a check.

```mermaid
flowchart LR
    subgraph Z1[Untrusted: internet]
        U[Customer or attacker]
    end
    subgraph Z2[Edge]
        GW[Gateway]
    end
    subgraph Z3[Application network]
        UI[ui]
        ID[identity]
        CH[checkout]
        WA[wallet]
        OR[orders]
    end
    subgraph Z4[Data and messaging]
        DB[(Databases)]
        MQ[[RabbitMQ and Kafka]]
    end
    subgraph Z5[Delivery]
        DEV[Codespace]
        GH[GitHub]
        AWS[AWS account]
    end

    U -->|B1| GW
    GW -->|B2| UI
    GW -->|B2| ID
    GW -->|B2| WA
    UI --> CH
    CH --> WA
    CH --> OR
    ID -->|B3| DB
    WA -->|B3| DB
    OR -->|B3| DB
    OR -->|B3| MQ
    DEV -->|B4| GH
    GH -->|B5| AWS
    AWS -.->|runs| GW
```

Catalog, cart and the two workers are left out to keep the diagram readable. They follow the same boundaries.

| Boundary | Crossing | What must be checked |
|---|---|---|
| B1 | Internet to gateway | TLS, request size, rate limits |
| B2 | Gateway to services | Who the user is, and what they may do |
| B3 | Services to data | A separate login for each service, with only the access it needs |
| B4 | Workspace to GitHub | No secrets, reviewed changes |
| B5 | GitHub to AWS | Temporary credentials, limited to one repository |

## 3. What we protect

| Asset | Why it matters |
|---|---|
| Wallet balances and ledger | Money. Mistakes must be impossible to hide |
| Passwords and signing keys | Whoever holds them can act as any customer |
| Customer and order data | Privacy |
| AWS account | Access to everything, and the bill |
| Source code and pipeline | Whoever changes them changes production |

Payments are simulated and all customer data is made up. We still treat both as real, because that is the skill we are practising.

## 4. What can go wrong

STRIDE is a checklist of six kinds of threat.

| STRIDE | Question to ask | Property it breaks |
|---|---|---|
| **S**poofing | Can someone pretend to be another user or service? | Authentication |
| **T**ampering | Can someone change data they should not? | Integrity |
| **R**epudiation | Can someone deny what they did? | Accountability |
| **I**nformation disclosure | Can someone read what they should not? | Confidentiality |
| **D**enial of service | Can someone stop it working? | Availability |
| **E**levation of privilege | Can someone gain more rights? | Authorization |

Likelihood and impact are judgements, not measurements. They show what to handle first.

| ID | STRIDE | Threat | Likelihood | Impact | Planned control | Milestone |
|---|---|---|---|---|---|---|
| T1 | T | A caller reaches checkout directly and chooses its own price | High | High | Check prices against the catalog, then block direct access | 2.10, 8.12 |
| T2 | S | Anyone can act as any customer, because the store has no sign-in | High | High | Identity service with short-lived tokens | 2.3 |
| T3 | E | A signed-in customer reads or charges another customer's wallet by changing an ID | High | High | Check ownership on every request, and test for it | 2.5, 16.6 |
| T4 | T | A double click or a retry charges the customer twice | High | High | Idempotency key and a double-entry ledger | 2.4, 2.5 |
| T5 | I | A secret is committed to the public repository | High | High | Gitleaks hook now, then a check in the pipeline | 1.5, 7.5 |
| T6 | E | A stolen AWS key is used to create expensive resources | Medium | High | Root MFA, budget alerts, temporary credentials only | 4.2, 4.3, 7.4 |
| T7 | T | A third-party action, package or image contains malicious code | Medium | High | Pin versions, scan, sign our images | 7.5, 11.3, 11.6, 11.7 |
| T8 | S | Someone guesses passwords or reuses leaked ones at sign-in | High | Medium | Strong password hashing, rate limits | 2.3, 12.6, 16.6 |
| T9 | I | A compromised service reads another service's database | Medium | High | Separate logins, default-deny network rules | 2.2, 8.12 |
| T10 | E | An attacker breaks out of a container that runs as root | Low | High | Non-root, no extra capabilities, read-only filesystem | 3.9, 8.13 |
| T11 | R | A payment is disputed and there is no trustworthy record | Medium | Medium | Append-only ledger, correlation IDs, audit logs | 2.5, 2.10, 16.8 |
| T12 | D | A flood of requests, or one slow service, stops checkout | Medium | Medium | Timeouts, circuit breaker, resource limits, rate limits | 2.4, 3.8, 12.6 |
| T13 | T | A fake or changed message is placed on RabbitMQ or Kafka | Low | Medium | Broker logins and permissions, message validation | 2.7, 2.8 |
| T14 | I | Tokens or personal data are written to logs | Medium | Medium | Structured logs with sensitive fields removed | 2.10, 10.5 |
| T15 | I | Terraform state exposes secrets stored inside it | Medium | High | Encrypted private bucket, no secrets in variables files | 5.3, 5.8 |

## 5. The first five to handle

1. **T5, committed secrets.** The repository is already public. The hook is in place, but it can be skipped, so the risk is reduced and not removed.
2. **T6, stolen AWS keys.** Must be handled before the first AWS resource is created.
3. **T2, no sign-in.** Most other checks depend on knowing who the user is.
4. **T3, reading another customer's wallet.** Signing in does not fix this. Being signed in is not the same as being allowed.
5. **T4 and T1, wrong payments.** Both change how much money moves.

## 6. What we accept for now

| Accepted risk | Why | Look at it again |
|---|---|---|
| Traffic between services is not encrypted in the Codespace | It stays on one private machine with made-up data | 11.12 |
| One database server for three services | Saves memory. Each service still has its own login | 13.3 |
| One person writes and approves changes | There is no second person. Pull requests still give a pause to check | 7.5 |
| Forwarded Codespace ports | They are private by default. Never make one public | Every session |

## 7. Did we do a good job?

This is a first version. We check it again when:

- a new service, data store or external connection is added
- something moves to AWS or gets a public address
- an incident or a scan finds something missing from the list

## 8. Practice

Try these before Module 02. Write your answers first, then discuss them.

1. A customer changes `/wallet/17` to `/wallet/18` in the address bar and sees another balance. Which STRIDE letter is it, and why did signing in not prevent it?
2. Find one threat to the **fraud consumer** that is missing from the table. Give it a STRIDE letter and a control.
3. T5 already has a control. Why is it still in the top five?

## 9. Quick revision

- Threat model: what are we building, what can go wrong, what will we do, did it work?
- Look hardest at the arrows that cross a trust boundary.
- STRIDE: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.
- Every risk is reduced, avoided, transferred or accepted. Write down the accepted ones.
