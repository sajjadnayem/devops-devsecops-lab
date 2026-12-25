# Docker Networking

```bash
docker network create store-front
docker network create --internal store-data               # no internet
docker run -d --name c1 --network store-front --network-alias catalog catalog:dev
docker network connect --alias catalog store-data c1      # add a second network
docker network inspect store-front                        # who is on it
docker ps --format '{{.Names}}  {{.Ports}}'               # what is published
```

**Test from inside a network**

```bash
docker run --rm --network store-front nginx:1.30.9-alpine wget -qO- -T 3 http://catalog:8080/health
docker run --rm --network store-front nginx:1.30.9-alpine nslookup catalog.    # keep the dot
```

| You see | Check |
|---|---|
| `bad address` | Are both on the same user-defined network? Is the name right? |
| `connection refused` | The container port, and whether the program listens on `0.0.0.0` |
| Works inside, not from the browser | `-p <machine port>:<container port>` |
| `0.0.0.0:5432` in `docker ps` | A database is open to every address. Use `127.0.0.1:5432:5432`, or do not publish it |

More detail: [Docker networking](../modules/03-linux-and-containers/docker-networking.md)
