# Module 03: Operations Scripts and Log Parsing

Milestone 3.10. Run in the Codespace on 2026-12-26. Code: [errors-5xx.sh](../../../scripts/ops/errors-5xx.sh), [slow-requests.py](../../../scripts/ops/slow-requests.py), [cert-expiry.py](../../../scripts/ops/cert-expiry.py).

## 1. Overview

Logs answer questions only when you can count, sort and compare them. We parsed the gateway's log with Bash and Python, and wrote three checks that a scheduler or a pipeline can run.

## 2. Concepts

| Term | Meaning |
|---|---|
| Pipe | Passes the output of one program to the next |
| Exit code | The number a program returns. 0 means success. Other programs read it, not the text |
| Standard error | A second output for error messages, so they never mix with the result |
| Percentile | p95 is the value that 95% of requests stay at or below |
| JSON and YAML | Two ways to write structured data. Our logs are JSON, Compose files are YAML |
| Virtual environment | A private folder for a project's Python packages |

**Bash or Python?** Use Bash to join existing commands. Use Python for calculations, structured data or careful error handling.

## 3. Workflow

```mermaid
flowchart LR
    G[gateway container] -->|docker compose logs| L[gateway.log]
    L --> E[errors-5xx.sh]
    L --> S[slow-requests.py]
    H[HTTPS hosts] --> C[cert-expiry.py]
    E --> X{Exit code}
    S --> X
    C --> X
    X -->|0| OK[Healthy]
    X -->|1| P[Problem found]
    X -->|2| B[The check itself failed]
```

## 4. The scripts

| Script | Exit 1 when | Options |
|---|---|---|
| `errors-5xx.sh` | The share of 5xx answers reaches the limit | `-t PERCENT`, default 5 |
| `slow-requests.py` | p95 reaches the limit | `--limit SECONDS`, default 1. `--top N`, default 5 |
| `cert-expiry.py` | A certificate is invalid or expires soon | `--days N`, default 30 |

All three return 2 when they could not check. **An empty log is a 2, not a 0:** no data is not proof that everything works.

Lines that matter:

| Line | Why |
|---|---|
| `set -euo pipefail` | Stops on a failed command, an undefined variable or a failure inside a pipe |
| `grep ... \|\| true` | `grep` returns 1 when it finds nothing, which `set -e` would treat as a failure |
| `fromjson?` in `jq`, `except ValueError` in Python | Skip nginx's own messages, which are not JSON |
| `timeout=5` | One silent host cannot block the whole check |
| `except SSLCertVerificationError` before `OSError` | The first is a kind of the second. The other order would hide it |

## 5. Commands

See [Operations scripts and log parsing](../../quick-reference/operations-scripts.md).

## 6. What the tests showed

We froze the wallet service with `docker compose pause`, then stopped it, and called it through the gateway.

| Fault | Requests | Status | Time | Gateway setting that ended the wait |
|---|---|---|---|---|
| Wallet frozen | 1 | 504 | 20.003 s | `proxy_read_timeout 20s` |
| Wallet stopped | 5 | 504 | about 2.002 s | `proxy_connect_timeout 2s` |

**The status was the same. Only the duration told the two faults apart.** A frozen process still gets connections, because the kernel accepts them for it.

| Check | Result | Exit code |
|---|---|---|
| 5xx, limit 5% | 6 of 49 requests, 12.2% | 1 |
| 5xx, limit 90% | The same | 0 |
| 5xx, empty log | No requests found | 2 |
| Slow requests, limit 1 s | p50 0.002 s, p95 2.002 s | 1 |
| Slow requests, limit 30 s | The same | 0 |
| Certificate of `github.com` | 32 days left | 0 |
| Expired test certificate | Invalid: certificate has expired | 1 |
| Host name that does not exist | Name or service not known | 2 |

The median, 2 ms, looked perfect while 12% of requests failed. This is why teams watch p95 as well.

### API calls

| Result | Meaning |
|---|---|
| `200` | Working |
| `401` | The service is alive, and refused a request without a token |
| `Connection refused` | Nothing listens on that port |

### YAML

A short Python program read the memory limits from `compose.yaml`. They add up to 5056 MB if every container ran at once. The migrations and `kafka-topics` stop after their work, so 512 MB of that is only used briefly.

## 7. Problems and fixes

| Problem | Fix |
|---|---|
| Exit code 127, `No such file or directory` | The script file had not been created yet |

## 8. Security

- Load YAML with `yaml.safe_load`. An unsafe loader can run code hidden in the file.
- Keep certificate verification on. Switching it off makes the error disappear, not the problem.
- Put variables in quotes in Bash, so that a file name with spaces stays one argument.
- Logs can hold personal data. Do not commit them.

## 9. Known limits

- The scripts read a saved log or a pipe. Module 10 replaces this with Prometheus, Loki and alerts.
- With few requests, one error changes the percentage a lot.
- Nothing runs the scripts on a schedule yet.

## 10. Quick revision

- `sort` before `uniq -c`, because `uniq` only compares neighbours.
- 0 healthy, 1 problem found, 2 could not check.
- 126: found but not allowed to run. 127: not found.
- Same status, different duration: different fault.
- An average or a median can hide failures. Read p95 too.
