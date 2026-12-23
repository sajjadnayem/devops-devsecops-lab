# Module 01: Open-source project options

**Status: approved on 2026-12-23. We use the AWS Retail Store sample.** Repositories were checked on 2026-12-23.

## Short answer

No project we checked contains everything on your list. The closest fit is the **[AWS Retail Store sample](https://github.com/aws-containers/retail-store-sample-app)**. We use it as the base and add the missing parts ourselves.

## Comparison

| Project | PostgreSQL | Redis | RabbitMQ | Kafka | Notes |
|---|---|---|---|---|---|
| **AWS Retail Store** | Yes | Yes | Yes | No | Also uses MySQL and DynamoDB, and can switch from RabbitMQ to SQS. Active, MIT-0 licence |
| [OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo) | Yes | Valkey, a Redis-compatible store | No | Yes | Excellent for tracing. Many services, so it is heavy. Active, Apache-2.0 |
| [dotnet/eShop](https://github.com/dotnet/eShop) | Yes | Yes | Yes | No | C#, built around .NET Aspire. Has no Dockerfiles in the repository. Active, MIT |
| [Google Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo) | Not by default | Yes | No | No | Very popular and simple, but little data or messaging to operate. Active, Apache-2.0 |
| [Instana Robot Shop](https://github.com/instana/robot-shop) | No | Yes | Yes | No | Archived, so it gets no security fixes |

## Why the AWS Retail Store fits

- **Five services in three languages:** Java (UI, cart, orders), Go (catalog) and Node.js (checkout). You learn to build and slim down images for each.
- **It matches AWS services directly:** RDS, ElastiCache, DynamoDB and SQS.
- **It has a built-in way to cause faults.** Endpoints can add delay, return errors or fail health checks, which is ideal for troubleshooting and chaos labs.
- **Tests and a database migration already exist.**

## What we add

| Missing piece | What we build |
|---|---|
| Authentication | `identity` service, Python |
| Payments | `wallet` service with a ledger, Python |
| Background worker | `notification` worker that reads RabbitMQ |
| Kafka | Order events, plus a `fraud` consumer |
| Gateway | Nginx first, Envoy later |

## How we avoid copying the answers

The project already includes Dockerfiles, Helm charts and Terraform, which are exactly what you want to learn to write.

1. We copy in only the application source, tests and licence notice.
2. You write your own Dockerfile, chart and Terraform.
3. The original infrastructure files are never added to this project. If you want to compare afterwards, they can be read in the AWS repository.

## Trade-offs

- Java services use more memory than Python ones. We will measure this in Module 03.
- You will read some code you did not write. That is normal in DevOps work.
- Our own services must fit around the existing order flow.

## Next

The resulting design is in [architecture.md](architecture.md).
