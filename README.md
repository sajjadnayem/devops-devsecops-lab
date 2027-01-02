# DevOps & DevSecOps Lab

A hands-on learning project: an online store built on the [AWS Retail Store sample](https://github.com/aws-containers/retail-store-sample-app), extended with our own services and taken from a development workspace to a secured, observable and automated deployment on AWS.

**Status:** Modules 01 to 03 are complete, and Module 04 (AWS fundamentals) is in progress. The whole store runs with Docker Compose in the Codespace: the AWS sample, our own identity, wallet, notification and fraud services, an account app and a gateway.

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
| [Account app and gateway](docs/modules/02-application-architecture/account-app-and-gateway.md) | The public entrance and what it blocks |
| [Logs and request IDs](docs/modules/02-application-architecture/logs-and-request-ids.md) | Following one order through every service |
| [Tests](docs/modules/02-application-architecture/testing.md) | Unit, integration and contract tests, and known problems |
| [Module 02 review](docs/modules/02-application-architecture/module-review.md) | One order through every component |
| [Linux core](docs/modules/03-linux-and-containers/linux-core.md) | Processes, signals, permissions and systemd |
| [Linux diagnostics](docs/modules/03-linux-and-containers/linux-diagnostics.md) | Finding out why a machine is slow |
| [A container by hand](docs/modules/03-linux-and-containers/container-by-hand.md) | Namespaces, cgroups and a virtual network without Docker |
| [Docker images](docs/modules/03-linux-and-containers/docker-images.md) | Dockerfile, layers, PID 1 and multi-stage builds |
| [Docker networking](docs/modules/03-linux-and-containers/docker-networking.md) | Names, separate networks and published ports |
| [Volumes, backup and restore](docs/modules/03-linux-and-containers/volumes-and-backup.md) | Keeping data, and proving that a backup works |
| [The full store in Docker Compose](docs/modules/03-linux-and-containers/docker-compose.md) | Startup order, health checks, profiles and memory limits |
| [Container security](docs/modules/03-linux-and-containers/container-security.md) | Fewer rights, scanned images and a private registry |
| [Operations scripts](docs/modules/03-linux-and-containers/operations-scripts.md) | Log parsing, and checks for errors, slow requests and certificates |
| [Linux networking](docs/modules/03-linux-and-containers/linux-networking.md) | Subnets, routes, handshakes and a firewall, built and broken on purpose |
| [Linux administration](docs/modules/03-linux-and-containers/linux-administration.md) | Packages, users, disks and limits, and what is inside images and containers |
| [Break-and-fix lab](docs/modules/03-linux-and-containers/break-and-fix.md) and [Module 03 review](docs/modules/03-linux-and-containers/module-review.md) | Faults, their symptoms and repairs, and the main lessons |
| [AWS mental model](docs/modules/04-aws-fundamentals/aws-mental-model.md) | Regions, zones, APIs and who is responsible for what |
| [Account safety](docs/modules/04-aws-fundamentals/account-safety.md) | Protecting the AWS account, cost alerts and an audit log |
| [IAM](docs/modules/04-aws-fundamentals/iam.md) | Roles, policies and how AWS decides what is allowed |
| [VPC](docs/modules/04-aws-fundamentals/vpc.md) | Subnets, routes and zones for the store |
| [Security groups and NACLs](docs/modules/04-aws-fundamentals/security-groups-and-nacls.md) | Two firewalls, told apart with flow logs |
| [EC2](docs/modules/04-aws-fundamentals/ec2.md) | A server without open ports, and data that survives its replacement |
| [Server access](docs/modules/04-aws-fundamentals/server-access.md) | Session Manager compared with a bastion and Client VPN |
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
