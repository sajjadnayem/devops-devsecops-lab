# Module 03: Break-and-Fix Lab

Milestone 3.11. Practised in the Codespace on 2026-12-26, with the full store running.

## 1. Overview

We broke the store and some test containers on purpose, looked at the symptoms, found the cause and repaired it. The aim is a fixed way of working, not a list of tricks.

## 2. Method

```mermaid
flowchart LR
    A[Symptom] --> B[Look: status, restarts, logs, numbers]
    B --> C[One possible cause]
    C --> D{Test it}
    D -->|wrong| B
    D -->|right| E[Repair]
    E --> F[Prove it with the first test]
    F --> G[Write it down]
```

Change one thing at a time. Look before you restart, because a restart destroys evidence.

## 3. The faults

### Backlog and lag: both workers stopped

| | Workers stopped, after 5 orders | 20 seconds after the restart |
|---|---|---|
| Customers | Could order normally | Could order normally |
| RabbitMQ `notifications` | 5 messages, 0 consumers | 0 messages, 1 consumer |
| Kafka group `fraud` | No active members, **lag 0** | Lag 0, position moved in partitions 0 and 2 |

All 5 confirmations and all 5 checks followed after the restart. Nothing was lost.

**The lag of 0 was wrong.** The 5 events were in partitions 0 and 2, where the group had never saved a position. With no active members, the tool listed only partition 1, where it had one. So a stopped consumer looked healthy.

- An alert needs more than lag: also check that the group has active members, and that every partition is listed.
- The events were read only because the consumer uses `auto.offset.reset: earliest`. With `latest` they would have been skipped.

### DNS: `catalog` taken off the `app` network

| Check | Result |
|---|---|
| `/catalog` through the gateway | `500` |
| `docker compose ps catalog` | Still `Up` |
| `curl http://catalog:8080` from inside `ui` | `(6) Could not resolve host` |
| Networks of `catalog` | Only `store_data` |
| After `docker network connect --alias catalog` | `200` |

Test from inside the container that has the problem. "Up" says that a process runs, not that others can reach it.

### Memory leak

Memory of a container with a 64 MB limit, every few seconds, in MiB:

```text
8  18  28  38  48  58 | 8  18  29  39  49  59 | killed again
```

- The saw-tooth is the typical picture of a leak. The kernel killed the process about every 24 seconds.
- The restart policy started it again each time, so `docker ps` said `Up`. Only the restart count, 2, and `dmesg` showed the problem.
- A higher limit only delays it. The repair is to find what the program never releases.

### Full disk

Practised in 3.13: a deleted log file that a program still held open. See [Linux administration](linux-administration.md#the-full-disk-with-no-files).

### Zombie process

A finished process stays in the process list until its parent collects its exit code. An orphan is handed to PID 1, and many programs do not expect that job.

| | Without `--init` | With `--init` |
|---|---|---|
| PID 1 | `sleep 600`, never collects anything | `docker-init` |
| The finished process | `Z    [sleep]`, parent 1 | Gone |

On the host it appeared as `[sleep] <defunct>`. In Compose, the setting is `init: true`. A few zombies are harmless, but thousands use up the process numbers.

## 4. Commands

See [Troubleshooting](../../quick-reference/troubleshooting.md).

## 5. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `docker top` showed no zombie | It lists processes from the container's cgroup, and the kernel leaves zombies out of `cgroup.procs` | Use `ps` on the host or inside the container |
| Lag 0 although events waited | See above | Compare with `kafka-get-offsets.sh`, and check for active members |

## 6. Security

- A leak or a flood of requests can stop a service. Memory limits keep the damage to one container.
- Logs and `dmesg` may contain personal data or internal names. Remove them before you share output.

## 7. Quick revision

- "Up" is not "healthy". Check restarts.
- Messages and 0 consumers: the worker is down. Messages and consumers: it is slow or failing.
- A monitoring number can be wrong. Ask what it does not show.
- You cannot kill a zombie. Repair its parent, or use `--init`.
