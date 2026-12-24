# Module 03: Linux Core

Milestone 3.1. Practised in the Codespace on 2026-12-24 with the `catalog` service and in-memory data.

## 1. Overview

A container is a normal Linux process with a restricted view and resource limits. So before Docker, we looked at how Linux starts, stops, protects and logs a process.

## 2. Concepts

| Term | Meaning |
|---|---|
| Process, PID | A running program and its number. Every process has a parent (PPID) |
| PID 1 | The first process. It adopts processes whose parent has ended, and cleans up after them |
| `/proc` | Live information from the kernel, shown as files. Nothing in it is on disk |
| Signal | A short message to a process. `SIGTERM` (15) asks it to stop, `SIGKILL` (9) forces it |
| Exit code | 0 means success. 128 plus the signal number means a signal ended the process |
| Mode | Read (4), write (2) and execute (1), for owner, group and everyone else |
| systemd | PID 1 on most Linux servers. Starts, restarts and logs services |
| Unit file | Tells systemd how to run a service |
| Drop-in | A small extra file that changes a unit. It is read after the main file |

## 3. Two process trees in one Codespace

```mermaid
flowchart TD
    subgraph Codespace container
        P1[docker-init, PID 1] --> D[dockerd and containerd]
        P1 --> S[sh and sshd]
        E[sh, PID 430, PPID 0] --> V[VS Code server]
        V --> B[bash, our terminal]
        B --> C[catalog]
    end
    X[Outside the container] -.->|most likely docker exec| E
```

The terminal was missing from `pstree`. Following the parents by hand ended at PID 430, whose PPID was 0. That means the parent is outside what the container can see. This restricted view is a PID namespace, which we build ourselves in 3.3.

## 4. Stopping a service

```mermaid
sequenceDiagram
    participant P as systemd, Docker or Kubernetes
    participant C as catalog
    P->>C: SIGTERM
    C->>C: Accept no new requests, finish running ones (up to 5 s)
    alt Finished in time
        C-->>P: Exit code 0
    else Still busy after 5 s
        C-->>P: Exit code 1, the customer gets nothing
    end
    Note over P,C: If it is still running at the platform's own limit, SIGKILL follows
```

| Test | Customer | Exit code of `catalog` |
|---|---|---|
| `SIGTERM`, no requests | None | 0 |
| `SIGKILL`, no requests | None | 137 |
| `SIGTERM` during a 3-second request | Full answer, HTTP 200 | 0 |
| `SIGKILL` during a 3-second request | Empty reply | 137 |
| `SIGTERM` during a 10-second request | Empty reply | 1, forced after exactly 5 seconds |

**Rule:** longest normal request < the program's own limit < the platform's limit.

## 5. Permissions

| Letter | On a file | On a folder |
|---|---|---|
| `r` | Read the content | List the names |
| `w` | Change the content | Add, rename or delete files (also needs `x`) |
| `x` | Run it | Pass through it |

Linux checks every folder on the path, not only the file. `namei -l <path>` shows them all.

## 6. Configuration: the systemd unit

```ini
[Unit]
Description=Retail store catalog service

[Service]
User=catalog
Environment=PORT=8081
ExecStart=/usr/local/bin/catalog
Restart=on-failure
RestartSec=2
TimeoutStopSec=10

[Install]
WantedBy=multi-user.target
```

- `User` must already exist. systemd does not create it.
- `Restart=on-failure` restarts after a crash, not after a clean exit.
- `TimeoutStopSec` is longer than the 5 seconds `catalog` gives its requests.

After a `SIGKILL`, systemd started `catalog` again with a new PID (271, then 298). Anything kept only in memory was lost.

## 7. Commands

See [Linux processes, permissions and systemd](../../quick-reference/linux-core.md).

## 8. Implementation notes

- PID 1 in the Codespace is `docker-init`, not systemd. We ran systemd in a temporary container from Red Hat's `ubi10-init` image, pinned by digest and limited to 256 MB.
- That container needed `--privileged`, which removes most of its isolation. It was for this lab only.
- `catalog` used about 29 MB of memory (RSS) when idle. This helps when we set limits in 3.8.
- We signalled a built program. `go run` starts the service as its own child, so a signal could go to the wrong process.

## 9. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `sudo -u nobody` asked for a password | Most likely, the Codespace allows `sudo` without a password only to become root. Not confirmed with `sudo -l` | `sudo runuser -u nobody -- <command>` |
| `nobody` could not read a file that everyone may read | The folder had `rw-` for everyone else, without `x` | `chmod 755` on the folder |
| New files in `/tmp` got mode 646, although `umask` was 0022 | Probably default ACLs on `/tmp`. Not confirmed | Set the mode yourself |
| `status=217/USER`, restarting again and again | First the unit named a wrong user, then the user did not exist | Correct `User=`, then `useradd --system` |

### Fault exercise

systemd reported `catalog` as active, but port 8081 did not answer. The drop-in `catalog.service.d/10-lab.conf` set `PORT=8018` and won over the main file. `systemctl cat` showed both files, and a request to 8018 answered. Removing the drop-in, then `daemon-reload` and `restart`, fixed it.

## 10. Security

- A secret file belongs to the user that needs it, with mode 600. `chmod 777` would let every user read and replace it.
- Set the mode of a secret file explicitly. Defaults can be wider than you expect, as in `/tmp` here.
- Run each service as its own user, with no login shell.
- Unit files belong to root with mode 644, because they decide what runs on the machine.
- A test of access control counts only if you first see the access work, then see it blocked.

## 11. Quick revision

- `kill` sends `SIGTERM`. Use `kill -9` only as the last step.
- 137 = killed by `SIGKILL`. 143 = ended by `SIGTERM` without handling it.
- `daemon-reload` rereads unit files. It does not restart the service.
- Active means the process runs. It does not mean anyone can reach it.
- `/proc/<PID>/environ` shows the settings a program was really started with.
- Confirm the cause with evidence, then fix it.
