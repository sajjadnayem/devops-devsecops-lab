# Container Security

Run these in `application/`.

**Is a container locked down?**

```bash
docker inspect -f '{{.Config.User}} {{.HostConfig.CapDrop}} {{.HostConfig.ReadonlyRootfs}}' <container>
docker compose exec gateway grep -E 'CapBnd|NoNewPrivs' /proc/1/status      # want zeros, and 1
docker compose exec gateway touch /var/tmp/x                                # want: Read-only file system
```

**Scan one image**

```bash
df -h /workspaces /tmp                                        # enough space?
mkdir -p /tmp/scan /tmp/trivy-cache
docker save store/ui:dev -o /tmp/scan/image.tar
docker run --rm -v /tmp/scan:/scan:ro -v /tmp/trivy-cache:/root/.cache/trivy \
  ghcr.io/aquasecurity/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36 \
  image --input /scan/image.tar --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed
rm /tmp/scan/image.tar
```

**Private registry**

```bash
docker compose -f registry/compose.yaml up -d --wait
docker login 127.0.0.1:5000 -u store --password-stdin < ~/.registry/password
docker tag store/catalog:dev 127.0.0.1:5000/store/catalog:$(git rev-parse --short HEAD)
docker push 127.0.0.1:5000/store/catalog:$(git rev-parse --short HEAD)      # prints the digest
docker pull 127.0.0.1:5000/store/catalog@sha256:<digest>
docker logout 127.0.0.1:5000
docker compose -f registry/compose.yaml down                                # keeps the images
```

| Problem | Look at |
|---|---|
| `Read-only file system` | The program needs that folder. Give it a tmpfs, not a writable disk |
| `Operation not permitted` | The program needs a capability. Find out why before you add only that one |
| `401` or `no basic auth credentials` | `docker login` first |
| `no space left on device` | `docker builder prune`, then `df -h` |

More detail: [Container security](../modules/03-linux-and-containers/container-security.md)
