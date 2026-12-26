# Module 03: Review

Prepared on 2026-12-26.

## 1. How it fits together

```mermaid
flowchart TB
    K[Linux kernel] --> N[Namespaces: what a process sees]
    K --> C[cgroups: what it may use]
    K --> O[OverlayFS: its files]
    K --> V[veth, bridge, firewall: its network]
    N & C & O & V --> D[A container]
    D --> S[Docker Compose: the whole store]
    S --> L[Logs, scripts and checks]
```

A container is a normal Linux process with limits. Every tool from this module works on it.

## 2. Symptom to cause

| Symptom | Look first at | Learned in |
|---|---|---|
| Machine is slow | `vmstat`, then CPU, disk or memory | [3.2](linux-diagnostics.md) |
| Exit code 137 | Memory limit, or stopped too slowly | [3.1](linux-core.md), [3.2](linux-diagnostics.md) |
| Name not found | Shared network, DNS, `/etc/hosts` | [3.6](docker-networking.md), [3.12](linux-networking.md) |
| Connection refused | Is something listening on that port and address? | [3.12](linux-networking.md) |
| Timeout | Firewall, route there, route back | [3.12](linux-networking.md) |
| `df` full, `du` low | `lsof +L1` | [3.13](linux-administration.md) |
| "Up", but not working | Restart count, `dmesg`, logs | [3.11](break-and-fix.md) |
| Same status, other duration | Which time limit ended the request? | [3.10](operations-scripts.md) |

## 3. Main lessons

1. Started is not ready, and "Up" is not healthy.
2. No data is not proof that all is well: an empty log, or a lag of 0.
3. Take rights away by default, and give back only what is needed.
4. Deleting something in a later image layer only hides it.
5. A backup counts only after a restore has worked.
6. Look before you restart.

## 4. What later modules reuse

| From Module 03 | Used in |
|---|---|
| Subnets, routes, stateful firewall | 04: VPC, route tables, security groups |
| `sudo` rules with least privilege | 04: IAM policies |
| Images, scans, registry | 07: pipeline and ECR |
| Health checks, limits, graceful shutdown, `securityContext` ideas | 08: Kubernetes |
| Log checks and percentiles | 10: Prometheus, Loki and alerts |

## 5. Open points

- [15 accepted findings in Spring Framework](container-security.md#9-security-and-known-limits). Look again before the store is reachable from the internet.
- AppArmor was not active for containers in the Codespace. Check it on a real server.
- Kafka monitoring must also cover missing members and missing partitions (Module 10).
- AWS plan type and account opening date are needed before Module 04.
