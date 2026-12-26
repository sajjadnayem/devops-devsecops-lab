# Module 03: Linux Administration and Container Internals

Milestone 3.13. Practised in the Codespace on 2026-12-26, with Docker Engine 29.9.2.

## 1. Overview

The first half is daily server work: packages, users, disks, open files and kernel messages. The second half looks inside images and running containers.

## 2. Concepts

| Term | Meaning |
|---|---|
| `apt` and `dpkg` | `apt` finds and downloads packages, `dpkg` installs them. On Red Hat: `dnf` and `rpm` |
| `sudo` rule | Who may run which command as which user |
| Mount | Makes a disk visible in a folder. Permanent mounts are listed in `/etc/fstab` |
| Inode | The record of one file. A disk can run out of inodes before it runs out of space |
| File descriptor | A process's number for an open file, socket or pipe |
| OverlayFS | Shows several folders as one. Docker uses it for image layers |
| OCI | Standards for image format, registries and starting a container |
| containerd, CRI-O | Manage images and containers. CRI-O is for Kubernetes only |
| runc | Creates one container from an OCI description, then exits |
| Manifest list | One image name that points to one image per processor type |

| Protection | Question it answers |
|---|---|
| Capabilities | Which root powers does the process have? |
| seccomp | Which system calls may it make? |
| AppArmor (Ubuntu, Debian) | Which files and actions may this program use, by path? |
| SELinux (Red Hat, Fedora) | The same goal, by labels on processes and files |

## 3. Architecture

### Who runs a container

```mermaid
flowchart LR
    C[docker CLI] --> D[dockerd] --> CD[containerd] --> SH[containerd-shim] --> P[Your process]
    SH -.->|config.json| R[runc: creates it, then exits]
    K[Kubernetes] --> CD
    K -.->|or| O[CRI-O]
```

### Where file changes go

```mermaid
flowchart TB
    M["What the container sees"] --> U["upperdir: only this container's changes"]
    M --> L["lowerdir: image layers, read-only, shared"]
```

## 4. Configuration

A `sudo` rule for one exact command:

```text
deploy ALL=(root) NOPASSWD: /usr/bin/du -sh /var/log
```

Building for two processor types without emulation:

```dockerfile
FROM --platform=$BUILDPLATFORM golang:<version> AS build
ARG TARGETOS TARGETARCH
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /hello main.go
```

The compiler runs on our own processor type and builds for the other one.

## 5. Commands

See [Linux administration](../../quick-reference/linux-administration.md).

## 6. What the tests showed

### `sudo`

| `deploy` tried | Result |
|---|---|
| `du -sh /var/log` | Allowed |
| `du -sh /root` | Refused: other argument |
| `cat /etc/shadow` | Refused |

### The full disk with no files

| Moment | `du` | `df` |
|---|---|---|
| Log deleted, program still running | 20K | 100% used |
| Program stopped | Not measured | 1% used |

`rm` removes only the name. The space comes back when the last program closes the file. `lsof +L1` shows who still holds it.

### Limits

| Test | Result |
|---|---|
| 50 files with a limit of 20 | `Errno 24, Too many open files` |
| Container over 32 MB | Exit code 137. `dmesg` named the process and `CONSTRAINT_MEMCG`: the container's own limit |

### Layers

| Action in the container | Found in `upperdir` |
|---|---|
| Create `/new.txt` | The new file |
| Change `/etc/passwd` | A full copy of the file |
| Delete `/bin/wget` | A device `0, 0` that hides it. The original stays in the image |

### Start of a container

- The parent of the process is `containerd-shim-runc-v2`, not Docker.
- `config.json` listed 14 capabilities and 7 namespaces, but **no user namespace**. Root in the container is therefore root on the host, with fewer powers.

### Two processor types

- One build made `amd64` and `arm64` images under one name.
- Running the `arm64` one failed with `exec format error`: the wrong processor type.
- The `unknown` entries in the manifest list are build records.
- `catalog` uses C code for SQLite. It would need a C cross-compiler or an ARM machine to build.

### Protections

| Test | Result |
|---|---|
| Default container | `Seccomp: 2`, filter on |
| `seccomp=unconfined` | `Seccomp: 0`, filter off |
| Own profile without `chmod` | `Operation not permitted`, even for root |
| AppArmor | Enabled in the kernel and listed by Docker, but the container was `unconfined` |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `sudo -u deploy` asked for a password | Our rule is `(root) NOPASSWD: ALL`: only root, no other user | Become root first: `sudo runuser -u deploy -- <command>` |
| The container had no AppArmor profile | Not proven. Probably because Docker itself runs inside a container in a Codespace | Check it on a real server: `cat /proc/1/attr/current` should say `docker-default` |

## 8. Security

- Give the smallest `sudo` rule. A rule for `vim`, `less`, `find` or `docker` gives full root.
- Check rules with `visudo -c` before installing them. A mistake can lock everyone out.
- `secure_path` should contain only folders that root owns. In the Codespace it does not, which is acceptable only because it is a personal workspace.
- Deleting a secret in a later layer does not remove it from the image. Use build secrets.
- `docker info` says what is available, not what a container really has. Check the process.
- On SELinux systems, a bind mount may need `:z` or `:Z`. Do not switch SELinux off.

## 9. Quick revision

- `du` low and `df` full: a deleted file is still open. `lsof +L1`.
- Too many open files: first look for a leak, then raise the limit.
- A process vanished without a log: `dmesg`.
- Changes go to `upperdir`, the image never changes.
- An image built with Docker runs on containerd and CRI-O, because all follow OCI.
- `exec format error`: wrong processor type.
