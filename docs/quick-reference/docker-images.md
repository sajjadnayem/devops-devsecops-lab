# Docker Images

```bash
docker build -t catalog:dev application/services/catalog   # the folder with the Dockerfile
docker images                                              # sizes
docker history catalog:dev                                 # which layer is large
docker run -d --name c1 --memory 64m -p 8081:8080 catalog:dev   # Codespace port 8081 to container port 8080
docker logs --tail 20 c1
docker stop c1 && docker rm c1
```

**Disk space**

```bash
docker system df                 # images, containers, volumes, build cache
docker builder prune             # build cache. Safe, but the next build is slower
docker image prune               # images without a name
```

Do not use `docker system prune --volumes`. Volumes can hold databases.

| You see | It usually means |
|---|---|
| `docker stop` takes 10 seconds, exit code 137 | A shell is PID 1. Use `CMD ["program"]`, or `exec` in the script |
| Libraries download again on every build | `COPY . .` comes before the download step |
| `exec: "sh": executable file not found` | A distroless image. Join its network from another container |
| `no such file or directory` for a program that is there | It needs system libraries that the image lacks. Build it static |

More detail: [Docker images](../modules/03-linux-and-containers/docker-images.md)
