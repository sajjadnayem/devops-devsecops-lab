# DevOps & DevSecOps Lab

A hands-on learning project: an online store built on the [AWS Retail Store sample](https://github.com/aws-containers/retail-store-sample-app), extended with our own services and taken from a development workspace to a secured, observable and automated deployment on AWS.

**Status:** Module 01 is complete. Module 02 is in progress: the store runs in the Codespace, and catalog, orders and cart have been connected to real databases. Our own identity service handles sign-in and tokens.

| Read this | For |
|---|---|
| [PROJECT-ROADMAP.md](PROJECT-ROADMAP.md) | Modules, milestones, progress, AWS budget |
| [Open-source options](docs/modules/01-project-foundation/open-source-options.md) | Why we build on the AWS Retail Store sample |
| [Architecture](docs/modules/01-project-foundation/architecture.md) | What we are building and why |
| [Workspace and repository](docs/modules/01-project-foundation/workspace-and-repository.md) | How the Codespace, secret scanning and `main` protection work |
| [Threat model](docs/modules/01-project-foundation/threat-model.md) | What can go wrong and where we fix it |
| [Running the store](docs/modules/02-application-architecture/running-the-store.md) | How the five services run and connect |
| [Connecting real databases](docs/modules/02-application-architecture/connecting-databases.md) | How catalog, orders and cart store data, and what survives a failure |
| [Identity service](docs/modules/02-application-architecture/identity-service.md) | Sign-in, tokens and roles |
| [Calls between services](docs/modules/02-application-architecture/service-calls.md) | Timeouts, retries, circuit breaker, idempotency |
| [Wallet service](docs/modules/02-application-architecture/wallet-service.md) | Payments and the double-entry ledger |
| [Redis](docs/modules/02-application-architecture/redis.md) | Expiring data and caching |
| [RabbitMQ](docs/modules/02-application-architecture/rabbitmq.md) | Background jobs, retries and dead letters |
| [Kafka and the outbox](docs/modules/02-application-architecture/kafka.md) | Events, consumer groups and replay |
| [Quick reference](docs/quick-reference/README.md) | Short revision notes |
| [Topic coverage](docs/topic-coverage.md) | Where each topic is practised |
| [CLAUDE.md](CLAUDE.md) | How Claude Code teaches in this project |

## Principles

1. Understanding comes before speed.
2. Everything runs in GitHub Codespaces first. AWS is used only when a lesson needs it, and destroyed the same day.
3. Security is part of every module.
4. A milestone counts only when it works, can be explained and is documented.

## Starting a session

Open the project in Claude Code and say: "Start today's session."
