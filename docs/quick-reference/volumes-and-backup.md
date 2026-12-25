# Volumes and Backup

```bash
docker volume ls
docker run -d -v app-data:/var/lib/postgresql/data ...    # volume
docker run -d -v "$PWD/config:/config:ro" ...             # bind mount, read-only
```

**Back up PostgreSQL**

```bash
mkdir -p ~/backups && chmod 700 ~/backups
(umask 077; docker exec <container> pg_dump -U <user> -d <database> -Fc > ~/backups/app.dump)
chmod 600 ~/backups/app.dump
docker exec -i <container> pg_restore --list < ~/backups/app.dump    # what is inside
```

**Restore into an empty database**

```bash
docker exec -i <container> pg_restore --exit-on-error -U <user> -d <database> < ~/backups/app.dump
```

Restore into a separate container first, and compare row counts or a checksum before you replace anything.

| Deletes data | Keeps data |
|---|---|
| `docker volume rm`, `docker compose down -v` | `docker rm`, `docker compose down` |
| `docker system prune --volumes`, for volumes without a name | `docker system prune` |

More detail: [Volumes, backup and restore](../modules/03-linux-and-containers/volumes-and-backup.md)
