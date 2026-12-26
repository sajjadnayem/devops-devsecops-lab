# Operations Scripts and Log Parsing

Run these from the top folder of the project.

```bash
mkdir -p ~/lab
(cd application && docker compose logs --no-log-prefix --no-color gateway) > ~/lab/gateway.log

scripts/ops/errors-5xx.sh -t 5 ~/lab/gateway.log           # share of 5xx answers, in percent
scripts/ops/slow-requests.py --limit 1 ~/lab/gateway.log   # p95, in seconds
scripts/ops/cert-expiry.py --days 30 github.com            # days until a certificate expires
echo $?                                                    # exit code of the last command
```

| Exit code | Meaning |
|---|---|
| 0 | Healthy |
| 1 | Problem found |
| 2 | The check itself failed, for example an empty log |
| 126 | The file has no permission to run |
| 127 | The command or file was not found |

**Quick questions to a log**

```bash
grep '^{' ~/lab/gateway.log > ~/lab/access.jsonl                                # only the JSON lines
jq -r '.status' ~/lab/access.jsonl | sort | uniq -c | sort -rn                  # requests per status
jq -r '[.seconds, .status, .path] | @tsv' ~/lab/access.jsonl | sort -rn | head  # slowest requests
jq -r '.time[0:16]' ~/lab/access.jsonl | sort | uniq -c                         # requests per minute
```

| You see | It usually means |
|---|---|
| `504` after 20 seconds | The service accepts connections but does not answer |
| `504` after 2 seconds | The service cannot be reached |
| `401` | The service works, and the token is missing or wrong |
| `Connection refused` | Nothing listens on that port |

More detail: [Operations scripts](../modules/03-linux-and-containers/operations-scripts.md)
