# Module 01: Application and Architecture

**Milestone 1.1. Base project chosen on 2026-12-23: AWS Retail Store sample.** Nothing has been imported or built yet.

Based on commit `d7a380b` of [aws-containers/retail-store-sample-app](https://github.com/aws-containers/retail-store-sample-app) (MIT-0 licence). We pin one commit so the application does not change underneath us. The reasons for choosing it are in [open-source-options.md](open-source-options.md).

## 1. What we are building

An online store where a customer browses products, fills a cart, checks out and pays from a wallet. AWS engineers wrote the store. We add sign-in, payments, background jobs, event streaming and a gateway, then build the whole platform around it.

## 2. Architecture

Blue parts exist in the Retail Store. Orange parts are ours.

```mermaid
flowchart TB
    U[Browser] --> GW[Gateway: Nginx, later Envoy]
    GW --> UI[ui: Java]
    GW --> AC[account app: React]
    GW --> ID[identity: Python]
    GW --> WA[wallet: Python]

    UI --> CA[catalog: Go]
    UI --> CT[cart: Java]
    UI --> CH[checkout: Node.js]
    UI --> OR[orders: Java]
    CH -->|charge| WA
    CH -->|create order| OR

    CA --> MY[(MariaDB)]
    CT --> DY[(DynamoDB Local)]
    CH --> RE[(Redis)]
    OR --> PG[(PostgreSQL)]
    ID --> PG
    WA --> PG

    OR -->|order created| RQ[[RabbitMQ]]
    RQ --> NW[notification worker: Python]
    OR -.->|outbox relay| KA[[Kafka]]
    KA --> FR[fraud consumer: Python]

    classDef base fill:#dbeafe,stroke:#1d4ed8,color:#111
    classDef ours fill:#ffedd5,stroke:#c2410c,color:#111
    class UI,CA,CT,CH,OR,MY,DY,RE,PG,RQ base
    class GW,AC,ID,WA,NW,KA,FR ours
```

| Component | Responsibility | Data | On AWS later |
|---|---|---|---|
| ui | Store pages, calls the other services | None | EKS or ECS |
| catalog | Products | MariaDB | RDS |
| cart | Shopping carts | DynamoDB | DynamoDB |
| checkout | Totals, shipping, submitting the order | Redis | ElastiCache |
| orders | Stores orders, announces new ones | PostgreSQL, RabbitMQ | RDS, SQS |
| identity | Sign-in, JWT, roles | PostgreSQL | RDS |
| wallet | Balances and a double-entry ledger | PostgreSQL | RDS |
| account app | Sign-in, wallet balance, order history | None | S3 with CloudFront, or Cloudflare Pages |
| notification worker | Simulated emails | RabbitMQ | EKS or Lambda |
| fraud consumer | Looks for unusual orders | Kafka | EKS |

`identity`, `wallet` and `orders` share one PostgreSQL server but have separate databases and logins. No service can read another's tables.

## 3. What happens at checkout

```mermaid
sequenceDiagram
    participant B as Browser
    participant U as ui
    participant C as checkout
    participant W as wallet
    participant O as orders
    participant R as RabbitMQ
    participant K as Kafka
    B->>U: Submit order
    U->>C: Submit checkout
    C->>W: Charge, with idempotency key
    W-->>C: Paid
    C->>O: Create order
    O->>O: Save order and outbox row together
    O-->>C: Order ID
    C-->>U: Confirmed
    U-->>B: Confirmation page
    O->>R: Order created
    O->>K: Relay publishes the outbox row
```

The wallet, outbox and Kafka steps are ours. Today, checkout only generates a random payment token and calls orders.

## 4. Real weaknesses in the current code

I read the checkout and orders source. It is a demo, so these are reasonable shortcuts for its authors. For us they are ready-made lessons.

| What the code does | What can go wrong | Where we fix it |
|---|---|---|
| Publishes to RabbitMQ after the database commit, with nothing saved to retry from | A crash in between loses the message for good | 2.8, outbox pattern |
| Declares its RabbitMQ queue as non-durable | A broker restart removes the queue and its messages | 2.7 |
| Creates the order, then deletes the checkout, with no idempotency key | Two quick clicks could create two orders | 2.4 |
| Calculates the total from prices sent in the request | Anyone who can reach the service directly could choose their own price | 2.10, then NetworkPolicy in 8.12 |
| Has no customer sign-in | Anyone can act as anyone | 2.3 |

One helpful detail: orders publishes to a RabbitMQ **fanout exchange**. Our worker can attach its own queue and receive every order without any change to the orders service.

### Why both RabbitMQ and Kafka?

| | RabbitMQ | Kafka |
|---|---|---|
| Message means | "Do this job" | "This happened" |
| After it is processed | Removed from the queue | Kept, and can be read again |
| Typical readers | One worker takes each job | Many independent consumers read everything |
| Our use | Send the confirmation | Fraud checks, analytics, audit |

## 5. Decisions

| # | Decision | Status | Choice |
|---|---|---|---|
| D1 | Application | Approved | Online store with a wallet and ledger |
| D2 | Build or reuse | Approved | AWS Retail Store sample plus our own services |
| D3 | Language for our services | Approved | Python FastAPI. It also prepares you for boto3 and log parsing |
| D4 | React frontend | Approved | Keep the Java store UI, and add a small React account app |
| D5 | Workspace | Approved | GitHub Codespaces with a dev container |
| D6 | Notes | Approved | Markdown in `docs/`, read and searched on GitHub. No separate notes app |

## 6. Memory plan

These are planning estimates. In milestone 3.8 we measured less: about 1.06 GB for `core` and 0.69 GB for `platform`, without load. See [Docker Compose](../03-linux-and-containers/docker-compose.md). In the end only RabbitMQ, Kafka and the workers became a profile, called `events`.

| Compose profile | Contents | Estimated memory |
|---|---|---|
| `core` | Five store services, their databases, gateway | 2.2 to 2.8 GB |
| `platform` | identity, wallet, RabbitMQ, Kafka, worker, consumer | 1.1 to 1.5 GB |
| `observability` | Prometheus, Grafana, Loki, Alloy | 0.6 to 1.0 GB |
| `search` | OpenSearch, optional and off by default | about 1 GB |
| Heavy Codespace only | SonarQube, ELK, Istio, multi-node Kubernetes | 3 GB or more each |

The first three should fit together in an 8 GB Codespace, but without much room to spare. The three Java services use the most, which makes them good practice for setting memory limits.

## 7. From workspace to production

```mermaid
flowchart LR
    A[Compose in Codespace] --> B[Kind in Codespace]
    B --> C[EC2 with Ansible]
    C --> D[EKS with Argo CD]
    D --> E[Cloudflare in front]
```

The application stays the same, and only the platform around it changes. The store's services already read their configuration from environment variables and have health endpoints. Ours will follow the same rules, write JSON logs to standard output and shut down cleanly on `SIGTERM`.

## 8. Repository layout

```text
devops-devsecops-lab/
├── CLAUDE.md
├── PROJECT-ROADMAP.md
├── README.md
├── docker-compose.yml
├── .devcontainer/       tools for the Codespace
├── .github/workflows/
├── application/
│   ├── UPSTREAM.md      source, commit and licence of the imported code
│   ├── frontend/        account app
│   ├── gateway/
│   ├── services/        ui, catalog, cart, checkout, orders, identity, wallet
│   └── workers/         notification, fraud
├── infrastructure/      terraform, ansible, kubernetes
├── monitoring/          prometheus, grafana, loki, alertmanager
├── security/            sast, dast, scanning, policies
├── cloudflare/
├── scripts/             setup, cleanup, validation
└── docs/
    ├── modules/         one folder per module
    └── quick-reference/ one short note per technology
```

- **`.github/workflows/` replaces `ci-cd/github-actions/`**, because GitHub runs workflows only from there.
- **`application/services/` holds the backend**, so there is no separate `backend/` folder.
- **Folders are created when a module needs them**, so an empty folder never looks like finished work.
- **The original Dockerfiles, Compose files, Helm charts and Terraform are never added to this project.** We write all of them ourselves.

## 9. Security starting points

| Asset | Main threat | First control |
|---|---|---|
| Customer credentials | Theft, reuse | Strong password hashing, short-lived tokens |
| Wallet ledger | Duplicate or altered payments | Idempotency keys, append-only entries |
| Cloud account | Leaked keys, surprise bills | MFA, no long-lived keys, budget alerts |
| Source and pipeline | Committed secrets, malicious dependencies | Gitleaks, pinned versions, branch protection |

The [threat model](threat-model.md) covers these in detail.

## 10. Knowledge check

Answer these in your own words before we tick milestone 1.1. Short answers are fine, and so are wrong ones.

1. Checkout calls the wallet directly, but the confirmation email goes through RabbitMQ. Why the difference?
2. The customer clicks "Submit order" twice. What stops them being charged twice?
3. The orders service saves an order, then crashes before telling RabbitMQ. What does the customer see, and what never happens?
4. Next month we add an analytics service that needs all past orders. Why does Kafka make that easier than RabbitMQ?
