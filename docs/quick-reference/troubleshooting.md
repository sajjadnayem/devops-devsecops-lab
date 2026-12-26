# Troubleshooting

Look before you restart. Run the Compose commands in `application/`.

```bash
docker compose ps -a
docker inspect -f '{{.RestartCount}} {{.State.OOMKilled}} {{.State.ExitCode}}' <container>
docker compose logs --since 15m <service>
docker stats --no-stream
sudo dmesg -T | grep 'Killed process' | tail

docker compose exec ui curl -sS -m 5 http://catalog:8080/health      # test from inside
docker inspect -f '{{range $n, $x := .NetworkSettings.Networks}}{{$n}} {{end}}' <container>

docker compose exec rabbitmq rabbitmqctl -q list_queues name messages consumers
K="docker compose exec -e KAFKA_HEAP_OPTS=-Xmx96m kafka /opt/kafka/bin"
$K/kafka-consumer-groups.sh --bootstrap-server kafka:9092 --describe --group fraud
$K/kafka-get-offsets.sh --bootstrap-server kafka:9092 --topic orders # the end of every partition

ps -eo pid,ppid,stat,args | awk '$3 ~ /^Z/'                          # zombies
```

| You see | It usually means |
|---|---|
| `Up 20 seconds` and many restarts | It crashes again and again. Read the logs and `dmesg` |
| Memory climbs, drops, climbs | A leak, hidden by the restart policy |
| Messages, 0 consumers | The worker is down. The messages wait |
| Lag 0 and no active members | Do not trust it. Compare with the end of every partition |
| `Could not resolve host` | The containers share no network, or the name is wrong |
| `Z` or `<defunct>` | The parent does not collect finished processes. Use `init: true` |

More detail: [Break-and-fix lab](../modules/03-linux-and-containers/break-and-fix.md), [Module 03 review](../modules/03-linux-and-containers/module-review.md)
