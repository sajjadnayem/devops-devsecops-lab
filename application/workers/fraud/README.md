# fraud consumer

Reads order events from Kafka and reports unusual orders in the log. It does not stop an order. Python and confluent-kafka.

| Variable | Meaning | Default |
|---|---|---|
| `RETAIL_FRAUD_KAFKA_BROKERS` | Kafka addresses, `host:port`, separated by commas | None, required |
| `RETAIL_FRAUD_TOPIC` | Topic to read. It must exist | `orders` |
| `RETAIL_FRAUD_GROUP` | Consumer group. A new name reads all events again | `fraud` |
| `RETAIL_FRAUD_MAX_TOTAL` | Report orders above this total, before shipping and tax | `20000` |

- The consumer has no port. `SIGTERM` lets it finish the current event and leave its group.
- Kafka can deliver an event twice. The consumer remembers the last 10000 event IDs, but only until it restarts.

```bash
python -m app     # start
pytest            # needs requirements-dev.txt
```
