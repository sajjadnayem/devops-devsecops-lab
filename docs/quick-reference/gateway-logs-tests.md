# Gateway, Logs and Tests

```bash
# Everything together, 37 checks
bash scripts/labs/module-02-check.sh

# All test suites, or only some
bash scripts/labs/run-tests.sh
bash scripts/labs/run-tests.sh cart orders

# Switch a feature while checkout runs
redis-cli SET feature:free-shipping on
redis-cli DEL feature:free-shipping      # back to the default

# Follow one request through JSON log files
grep -h '"requestId":"<id>"' *.log
```

| You see | It usually means |
|---|---|
| `429` | Too many sign-in attempts. Wait a minute |
| `404` for a path that exists | The gateway does not make it public |
| `502` from the gateway | The service behind it is down, or its address is wrong |
| A contract test fails | One service changed its messages. Change the contract file and both sides together |

More detail: [Gateway](../modules/02-application-architecture/account-app-and-gateway.md), [logs](../modules/02-application-architecture/logs-and-request-ids.md), [tests](../modules/02-application-architecture/testing.md)
