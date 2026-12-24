# notification worker

Reads new orders from RabbitMQ and sends a simulated confirmation, written to the log. Python and pika.

| Variable | Meaning | Default |
|---|---|---|
| `RETAIL_NOTIFICATION_RABBITMQ_URL` | `amqp://user:password@host:5672/%2F` | None, required |
| `RETAIL_NOTIFICATION_MAX_ATTEMPTS` | Attempts before a job is given up | `3` |
| `RETAIL_NOTIFICATION_RETRY_DELAY_MS` | Wait before each retry | `5000` |
| `RETAIL_NOTIFICATION_SIMULATE_FAILURE` | For practice: every attempt fails | `false` |

| Queue | Holds |
|---|---|
| `notifications` | Jobs to do |
| `notifications.retry` | Failed jobs, waiting to be tried again |
| `notifications.dead` | Jobs that failed every attempt, or cannot be read. Nothing reads it: a person decides |

- The worker has no port. `SIGTERM` lets it finish the current job.
- A crash after sending but before acknowledging sends the confirmation twice. RabbitMQ promises at least once, not exactly once.
- RabbitMQ does not change an existing queue. To use another retry delay, delete `notifications.retry` first.

```bash
python -m app     # start
pytest            # needs requirements-dev.txt
```
