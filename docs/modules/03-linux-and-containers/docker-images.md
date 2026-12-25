# Module 03: Docker Images

Milestones 3.4 and 3.5. Practised in the Codespace on 2026-12-24 and 2026-12-25. Result: [the Dockerfile of `catalog`](../../../application/services/catalog/Dockerfile).

## 1. Overview

We packaged the real `catalog` service. The first image worked but took 2.9 GB. The final one takes 52 MB, and holds the program and almost nothing else.

## 2. Concepts

| Term | Meaning |
|---|---|
| Dockerfile | The recipe |
| Image | The packaged result, made of read-only layers |
| Container | A running process made from an image, with its own writable layer |
| Layer | The files changed by one instruction |
| Build cache | A finished step is reused until it, or something before it, changes |
| Build context | The folder sent to the build. `.dockerignore` keeps files out |
| Multi-stage build | One image to build, another to run |
| Distroless image | Has what a program needs to run, but no shell and no package manager |

## 3. Architecture

```mermaid
flowchart LR
    subgraph Build stage, thrown away
        G[Go toolkit and Debian] --> L[Libraries] --> S[Source code] --> P[catalog program]
    end
    subgraph Final image, 52 MB
        D[distroless/static] --> F[catalog program]
    end
    P -->|COPY --from=build| F
```

## 4. Configuration

| Line | Why |
|---|---|
| `FROM ...@sha256:...` | Pins the exact image. A tag can be moved to other content |
| `COPY go.mod go.sum` before `COPY . .` | Libraries change less often than code, so they stay cached |
| `RUN --mount=type=cache` | Keeps downloads and compiled parts between builds, outside the image |
| `-extldflags "-static"` | One self-contained file, because the final image has no system libraries |
| `-s -w`, `-trimpath` | Leave out debug data and build paths |
| `USER 65532` | Not root. A number, because Kubernetes can check a number but not a name |
| `EXPOSE 8080` | Documentation only. `docker run -p` publishes the port |
| `CMD ["..."]` with brackets | Starts the program directly as PID 1, so it receives `SIGTERM` |

## 5. Life of a container

```mermaid
stateDiagram-v2
    [*] --> Running: docker run
    Running --> Exited: docker stop, or the program ends
    Exited --> Running: docker start
    Exited --> [*]: docker rm
```

`docker stop` keeps the container and its files. `docker rm` deletes both.

## 6. Commands

See [Docker images](../../quick-reference/docker-images.md).

## 7. What the tests showed

| | One stage | Multi-stage |
|---|---|---|
| Disk usage | 2.9 GB | 51.9 MB |
| Compressed content | 688 MB | 12.1 MB |
| Build after a code change | 134 s for the compile step | 68 s in total |
| Shell inside | Yes | No |

### The PID 1 trap

| Started as | `docker stop` took | Exit code |
|---|---|---|
| `catalog` directly | 0.15 s | 0 |
| `sh -c 'catalog; echo stopped'` | 10.2 s | 137 |

In the second case the shell is PID 1. It does not pass `SIGTERM` on, and the kernel ignores the signal for a PID 1 that has no code for it. After 10 seconds Docker sends `SIGKILL`, and running requests are lost.

**Fix:** the bracket form of `CMD`. A start script must end with `exec <program>`.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `open Dockerfile: no such file or directory` | The path pointed to the folder above | Give the folder that holds the Dockerfile |
| Low disk space in the Codespace | A 2.9 GB image, the build cache and older images | Remove unused images and `docker builder prune` |

## 9. Security

- No shell, compiler or package manager in the final image, so an attacker finds fewer tools and there is less to patch.
- The program runs as a normal user.
- Never copy a secret into an image or pass it with `ARG` or `ENV`. Deleting it in a later layer does not remove it from the earlier one.
- Pinned images do not update themselves. They must be renewed regularly, which we automate later.

To look into a container without a shell, borrow the tools of another one:

```bash
docker run --rm --network container:<name> nginx:1.30.9-alpine wget -qO- localhost:8080/health
```

A health check in Compose cannot use `sh` or `curl` with this image either, so catalog has none. Kubernetes checks a service from outside, and will not need them.

## 10. Quick revision

- Order the Dockerfile from rarely changed to often changed.
- Build in one stage, run in another.
- Brackets in `CMD`, or `exec` in a script.
- `docker stop` that takes 10 seconds means that `SIGTERM` did not arrive or was ignored.
