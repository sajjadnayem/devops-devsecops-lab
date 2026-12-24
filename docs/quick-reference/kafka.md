# Kafka

Replace `kafka` with the container name, and use the address that the broker advertises.

```bash
B=127.0.0.1:29092
K="docker exec -e KAFKA_HEAP_OPTS=-Xmx96m kafka /opt/kafka/bin"

$K/kafka-topics.sh --bootstrap-server $B --create --topic orders --partitions 3
$K/kafka-topics.sh --bootstrap-server $B --describe --topic orders
$K/kafka-console-consumer.sh --bootstrap-server $B --topic orders --from-beginning --max-messages 5
$K/kafka-consumer-groups.sh --bootstrap-server $B --describe --group fraud
```

In the last output, **LAG** is the number of events not read yet. A lag that keeps growing means the consumers are too slow or stopped.

| You see | It usually means |
|---|---|
| The client connects, then fails with another address | `KAFKA_ADVERTISED_LISTENERS` is wrong for that client |
| Orders logs `Events not sent, will try again` | Kafka is down, or the topic does not exist |
| Rows stay in the `outbox` table | The same. They are sent when Kafka is back |

More detail: [Kafka and the outbox](../modules/02-application-architecture/kafka.md)
