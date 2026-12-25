# Module 03: Docker Networking

Milestone 3.6. Practised in the Codespace on 2026-12-25 with the `catalog` image.

## 1. Overview

A recreated container can get a new address. So services find each other by name, and separate networks decide who can reach whom.

## 2. Concepts

| Term | Meaning |
|---|---|
| Default bridge, `docker0` | Used when no network is named. It has no DNS for container names |
| User-defined network | Your own bridge, with DNS for names and aliases |
| `127.0.0.11` | Docker's DNS server inside every container on such a network |
| Alias | An extra name. Several containers can share one |
| Internal network | No way out to the internet |
| Published port, `-p` | Opens a port of the machine and passes it to the container |

## 3. Architecture for our store

```mermaid
flowchart LR
    B[Browser] -->|published port| G[gateway]
    subgraph store-front
        G --> C[catalog]
    end
    subgraph store-data, internal
        C --> D[(database)]
    end
```

`catalog` belongs to both networks. The gateway cannot reach the database, and the database cannot reach the internet.

## 4. How a name is found

```mermaid
sequenceDiagram
    participant G as gateway
    participant D as Docker DNS, 127.0.0.11
    participant C as catalog
    G->>D: Where is "catalog"?
    D-->>G: Its address on a network we share
    G->>C: Request to that address, container port
```

If they share no network, the name is not found at all.

## 5. Commands

See [Docker networking](../../quick-reference/docker-networking.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| Name on the default network | `bad address` |
| Name on our own network | `OK` |
| Name from a container on another network | `bad address` |
| The same, after `docker network connect` | `OK` |
| Internet from a normal network | Works |
| Internet from an `--internal` network | Does not work |
| `-p 8091:8080` | Open on `0.0.0.0` and `[::]`, every address of the machine |
| `-p 127.0.0.1:8092:8080` | Open to the machine itself only |

`ip -br link` showed one bridge per network and one veth cable for each connection of a container: the same parts we [built by hand](container-by-hand.md).

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `nslookup catalog` said `NXDOMAIN`, but `wget http://catalog:8080` worked | This small `nslookup` added the Azure domain of the Codespace to the name. The service was fine | End the name with a dot: `nslookup catalog.` |

A failing test tool does not always mean a failing service. Test with a real request too.

## 8. Security

- Publish only what the outside needs. For our store that is the gateway.
- `-p 5432:5432` opens a database on every address. Docker writes its own firewall rules, so tools such as `ufw` may not stop it.
- Put databases on an internal network.
- Containers on one network can reach every port of each other. Separate them when they have no reason to talk.

## 9. Quick revision

- Use names, never container addresses.
- Containers on the same network use the container port. `-p` is for the outside.
- `localhost` inside a container is the container itself.
- `bad address` means the name was not found: check the networks first.
