# Module 03: Linux Diagnostics

Milestone 3.2. Practised on 2026-12-24 in a Codespace with 2 cores and 8 GB of memory.

## 1. Overview

"The server is slow" is a symptom. The cause is usually one busy resource: CPU, memory, disk or network. We created each kind of load and learned which numbers give it away.

## 2. Concepts

| Term | Meaning |
|---|---|
| Load average | Average number of tasks running, waiting for a CPU, or stuck waiting (usually for disk), over 1, 5 and 15 minutes |
| `available` memory | What programs can still get. `free` is lower, because Linux uses spare memory as a file cache |
| `wa` | CPU idle while waiting for disk |
| Pressure | Share of time that tasks were held up by a resource, in `/proc/pressure` |
| cgroup | The kernel feature that limits the memory and CPU of a group of processes |
| System call | A program's request to the kernel, such as reading a file or accepting a connection |

## 3. Workflow

```mermaid
flowchart TD
    A[The machine is slow] --> B[vmstat 1 5]
    B -->|r above the core count, us high| C[CPU: top]
    B -->|b and wa high| D[Disk: iostat, then pidstat -d]
    B -->|available low| E[Memory: free, top, out-of-memory kills]
    B -->|nothing busy| F[Network or waiting: ss, strace]
    C --> G[Find the process, then its parent]
    D --> G
    E --> G
    F --> G
```

## 4. What the tests showed

### CPU against disk

| `vmstat` | Four endless loops | Four disk writers |
|---|---|---|
| `r`, needs a CPU | 5 to 13 | 0 |
| `b`, stuck waiting | 0 | 4 |
| `us` | 92 to 97% | 2 to 7% |
| `wa` | 0 | 75 to 92% |

The load average was only 1.90 while up to 13 tasks wanted a CPU, because it reacts slowly. Notice a problem with the load average, and judge the present with `vmstat`.

### A full disk queue

| `iostat` | 1 writer | 4 writers |
|---|---|---|
| Written | 199,000 KB/s | 199,000 KB/s |
| `w_await` | 5 ms | 20 ms |
| Queue, `aqu-sz` | 1 | 4 |

The disk was already full with one writer. More writers only made everyone wait longer.

### Out of memory

A container limited to 64 MB was killed with exit code 137, and Docker reported `OOMKilled=true`. The machine itself had almost no memory pressure: the container hit its own limit.

### Listening addresses

| `ss -ltnp` shows | Through `localhost` | Through the machine's address |
|---|---|---|
| `127.0.0.1:8099` | Answers | No connection |
| `*:8081` | Answers | Answers |

Every container has its own `127.0.0.1`. A program that listens only there cannot be reached from other containers.

### One request in `strace`

`accept4` (connection), `read` (request), `write` (log line), `write` (answer). About 2 ms in total.

## 5. Configuration

`iostat` and `pidstat` come from the `sysstat` package, which the Codespace image does not include. It is installed with `onCreateCommand` in the dev container.

## 6. Commands

See [Find out why a machine is slow](../../quick-reference/linux-diagnostics.md).

## 7. Troubleshooting exercise

**Report:** the server feels slow, and nothing was deployed.

**Cause:** a background program, `report-export`, writes 4 KB blocks and makes the disk confirm each one. A script starts it again whenever it ends.

**Method:** `iostat` for the disk, `pidstat -d` for the process, `/proc/<PID>/fd` for the file, `ps` for the parent. Stop the parent, not only the program, or it comes back.

## 8. Problems and notes

- The load was 4.77 shortly after the Codespace started, and had fallen before we measured. The averages since startup suggest CPU and disk work together, but it cannot be proven. This is why production records metrics all the time.
- The first line of `vmstat` is the average since startup, not the present.

## 9. Security

- `strace` shows data in plain text. On the identity service it would show passwords and tokens.
- HTTPS protects the network, not the inside of the server. Root can read almost everything, so few people should have it.
- `strace` also slows a program down. Use it briefly in production.
- Listen on `127.0.0.1` when only the same machine needs the service.

## 10. Quick revision

- Read `available`, not `free`.
- High `r` means CPU. High `b` and `wa` mean disk.
- More cores do not fix a slow disk.
- 137 says `SIGKILL`. `OOMKilled=true` says memory.
- `127.0.0.1` is private to one machine or container.
