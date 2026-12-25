# Docker Compose

Run these in `application/`.

```bash
docker compose config -q                                      # is the file valid?
docker compose up -d --wait gateway                           # the store
docker compose up -d --wait gateway notification fraud        # with the events profile on
docker compose ps -a
docker compose logs --tail 30 <service>
docker compose build <service> && docker compose up -d <service>
docker stats --no-stream
docker compose down                                           # keeps the data
```

**Never** run `docker compose down -v`: it deletes the databases.

| Problem | Look at |
|---|---|
| `run the setup first` | A password is missing in `.env` |
| A service never becomes healthy | `docker compose logs <service>`, then `docker inspect -f '{{json .State.Health}}' <container>` |
| Exit code 137 | It reached its memory limit, or did not stop in time |
| Gateway answers 502 | `docker compose restart gateway` |
| Password refused by a database | `.env` changed after the volume was created |
| A setting seems to belong to the wrong service | Indentation. Services have 2 spaces |

**Follow one order**

```bash
docker compose logs checkout wallet orders notification fraud | grep <request-id>
```

More detail: [The full store in Docker Compose](../modules/03-linux-and-containers/docker-compose.md)
