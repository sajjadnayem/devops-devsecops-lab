# Module 03: Container Security

Milestone 3.9. Built and tested in the Codespace on 2026-12-25.

## 1. Overview

Three improvements to the store from [Docker Compose](docker-compose.md):

1. **Hardening:** containers run without root, without special rights and, where possible, with a read-only disk.
2. **Scanning:** Trivy looks for known vulnerabilities in our ten images. We fixed what we could.
3. **Private registry:** images are stored behind a login and pulled by digest.

None of this stops an attacker from finding a bug in the application. Hardening limits what they can do afterwards, and scanning removes known bugs before they are used.

## 2. Concepts

| Term | Meaning |
|---|---|
| Capability | One piece of root's power, such as changing the owner of any file. Docker gives a container 14 by default |
| `cap_drop: [ALL]` | Takes all of them away |
| `no-new-privileges` | A program cannot gain more rights than the one that started it, for example through `sudo` |
| `read_only: true` | The container's own disk cannot be changed. Volumes and tmpfs stay writable |
| tmpfs | A small folder in memory. It is empty again after a restart |
| CVE | The public number of a known vulnerability |
| Fixable | A version without the vulnerability exists |
| Reachable | Our code really uses the vulnerable part |
| Registry | A server that stores images |
| Tag and digest | A tag is a name that can be moved to another image. A digest is calculated from the content, so it always means the same image |

## 3. Architecture and workflow

```mermaid
flowchart LR
    B[Build image] --> S[Trivy scan]
    S -->|fixable problem| U[Update or remove the package]
    U --> B
    S -->|accepted| T[Tag with the commit]
    T --> P[Push to the registry]
    P --> D[Pull by digest]
    D --> R[Run with fewer rights]
```

We did these steps by hand. Later, GitHub Actions does them for every change.

## 4. Configuration

| File in `application/` | Change |
|---|---|
| `compose.yaml` | Two shared blocks, `x-locked` and `x-locked-app` |
| `docker/*.Dockerfile` | No package managers in the Python and Node.js images, and updated system packages |
| `pom.xml`, `go.mod`, `yarn.lock` of the imported services | Newer libraries |
| `registry/compose.yaml` | The private registry |

The two blocks:

```yaml
x-locked: &locked
  cap_drop: [ALL]
  security_opt: ["no-new-privileges:true"]

x-locked-app: &locked-app
  <<: *locked
  read_only: true
  tmpfs: ["/tmp:size=32m"]
```

| Block | Used by |
|---|---|
| `x-locked-app` | All our services and their migrations, the gateway, redis |
| `x-locked` | postgres, mariadb, rabbitmq, dynamodb, kafka and its topics job |

A service that sets its own `tmpfs` replaces the list from the block. The lists are not joined.

The registry login is kept outside the repository, in `~/.registry`. The registry receives only a bcrypt hash of the password.

## 5. Commands

See [Container security](../../quick-reference/container-security.md).

## 6. What the tests showed

**Hardening**

| Check | Before | After |
|---|---|---|
| Services that drop all capabilities | 0 of 19 | 19 of 19 |
| Running containers without a set user (root) | 4 | 0 |
| Capabilities the gateway can ever get (`CapBnd`) | `00000000a80425fb` | `0000000000000000` |
| `NoNewPrivs` in the gateway | 0 | 1 |
| Writing a file in the gateway's `/var/tmp` | Worked | `Read-only file system` |

**Scanning** (critical / high / fixable)

| Image | First scan | Last scan |
|---|---|---|
| identity, wallet, notification, fraud (each) | 0 / 54 / 1 | 0 / 53 / 0 |
| catalog | 0 / 5 / 5 | 0 / 0 / 0 |
| gateway | 0 / 9 / 9 | 0 / 0 / 0 |
| checkout | 2 / 81 / 30 | 0 / 52 / 0 |
| cart | 6 / 8 / 12 | 5 / 2 / 5 |
| orders | 8 / 12 / 18 | 5 / 2 / 5 |
| ui | 4 / 9 / 11 | 4 / 3 / 5 |
| **Fixable in total** | **89** | **15** |

**The store still works**

| Test | Result |
|---|---|
| All services with the new images | Healthy |
| Existing tests of orders, catalog and checkout | Passed |
| One order through the gateway | Confirmation sent, event in Kafka, fraud check done, with one request ID in all three logs |

**Registry**

| Test | Result |
|---|---|
| Request without login | `401` |
| catalog and identity pushed, deleted locally, and pulled by digest | Both came back |

## 7. Implementation notes

- **Databases run directly as their own user.** The official images start as root only to change the owner of the data folder, and then switch. Our volumes already have the right owner. On a new, empty volume, check that the first start works.
- **The gateway needs three writable folders**: `/tmp`, `/var/cache/nginx` and `/etc/nginx/conf.d`. Its start script writes the nginx configuration into the last one.
- **`pip`, `npm` and `yarn` are not needed at runtime.** They bring their own vulnerable libraries, and they are useful tools for an attacker.
- **Trivy reads a saved image file**, not the Docker socket. Whoever has the socket controls the whole machine.
- **Trivy is pinned by digest.** In March 2026, attackers published harmful Trivy versions.
- **The registry listens only on `127.0.0.1`,** because it has no HTTPS. A shared registry needs HTTPS to protect the password.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| Docker refused to start the gateway | A tmpfs path had no `/` at the start: `var/cache/nginx` | Use the full path. `docker compose config -q` does not find this mistake |
| With `--read-only`, the gateway image stopped at `/etc/nginx/conf.d/default.conf` | The start script writes there | A tmpfs for that folder |
| `no space left on device` during the builds, and Kafka restarted again and again | Images, build cache and the Trivy database filled the disk | `docker builder prune`, and the Trivy cache moved to `/tmp`, a separate disk. Kafka recovered by itself |

Check the disk with `df -h /workspaces /tmp` **before** large builds.

## 9. Security and known limits

**Accepted for now: 15 findings in Spring Framework 6.2.19** (5 each in cart, orders and ui).

| Question | Answer |
|---|---|
| Why not fixed? | The fix listed by Trivy is Spring 7.0.9. That needs Spring Boot 4, a large upgrade |
| Can they be used against us? | For several, the vulnerable feature was not found in our code. CVE-2026-59282 may be reachable through the forms of ui, and could slow it down. CVE-2026-47892 and CVE-2026-47893 were not checked in detail |
| What limits the damage? | The gateway accepts at most 100 KB per request. ui has a memory limit and restarts after a crash |
| When do we look again? | Before the store is reachable from the internet, or when a fix for 6.2 appears |

Other limits:

- Findings without a fix remain, some of them critical, in cart, orders and ui. We have not examined them one by one.
- postgres, mariadb, rabbitmq, dynamodb and kafka do not have a read-only disk.
- A scan finds only vulnerabilities known on that day. It must be repeated, not only when the code changes.
- The images are not signed yet, so a pull does not prove who built them.
- `docker login` stores the password unencrypted in `~/.docker/config.json`. Run `docker logout` afterwards.

## 10. Quick revision

- Non-root is the first layer. Without capabilities, and with `no-new-privileges`, a process cannot win back root's power.
- With a read-only disk, an attacker cannot change the program or leave files behind, except in the tmpfs folders.
- The smallest image has the fewest problems: catalog has no shell and no package manager, and went to 0 findings.
- Fix what is fixable. Write down what you accept, why, and when you will look again.
- Use tags for people and digests for machines.
