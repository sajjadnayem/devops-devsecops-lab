# Quick Reference

One short note per topic, for revision. Each note links to the full module notes.

| Note | Use it when | Module |
|---|---|---|
| [Git hooks and branch protection](git-hooks-and-branch-protection.md) | You start or finish a change, or a secret was committed | 01 |
| [Run the store](run-the-store.md) | You need the store running in the Codespace | 02 |
| [Service databases](service-databases.md) | You need catalog, orders or cart with a real database | 02 |
| [Identity service](identity-service.md) | You need sign-in and tokens, or a token is rejected | 02 |
| [Calls between services](service-calls.md) | One service is slow or failing, or an order may be duplicated | 02 |
| [Wallet, Redis and RabbitMQ](wallet-redis-rabbitmq.md) | You test payments, cached data or background jobs | 02 |
| [Kafka](kafka.md) | You read events, or a consumer falls behind | 02 |
| [Gateway, logs and tests](gateway-logs-tests.md) | A request is blocked, you follow one order, or you run the tests | 02 |
| [Linux processes, permissions and systemd](linux-core.md) | A process stops, a file is refused, or a service does not start | 03 |
| [Find out why a machine is slow](linux-diagnostics.md) | CPU, memory, disk or network is the bottleneck | 03 |
| [What a container is made of](container-by-hand.md) | You look inside a container from the host, or it hits a limit | 03 |
| [Docker images](docker-images.md) | You build an image, it is too large, or it stops slowly | 03 |
| [Docker networking](docker-networking.md) | Containers cannot reach each other, or a port is open too widely | 03 |
| [Volumes and backup](volumes-and-backup.md) | You keep, save or restore data | 03 |
| [Docker Compose](docker-compose.md) | You start the whole store, or one of its containers fails | 03 |
| [Container security](container-security.md) | You lock a container down, scan an image, or use the private registry | 03 |
| [Operations scripts and log parsing](operations-scripts.md) | You count errors, find slow requests or check a certificate | 03 |
| [Linux networking](linux-networking.md) | A connection is refused, times out or has a certificate error | 03 |
| [Linux administration](linux-administration.md) | A disk is full, a user needs `sudo`, a process hits a limit, or you look inside an image | 03 |
| [AWS basics](aws-basics.md) | You sign in, an AWS call fails, a resource seems to be missing, or you ask who changed something | 04 |
| [IAM](iam.md) | You get `AccessDenied`, or need to work as a role | 04 |
| [VPC](vpc.md) | A server cannot be reached, or you read a Terraform plan | 04 |
| [Security groups and NACLs](security-groups-and-nacls.md) | A connection times out and you must find which firewall drops it | 04 |
| [EC2](ec2.md) | You start, replace or enter a server, or user data did not run | 04 |
| [Server access](server-access.md) | You open a private port, get `TargetNotConnected`, or ask who entered a server | 04 |
| [Troubleshooting](troubleshooting.md) | Something is broken and you do not know where to start | 03 |

Add a row here whenever a new note is written. To search all notes on GitHub, press `/` in the repository and type a word.
