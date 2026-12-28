# Security groups and NACLs

```bash
# In infrastructure/terraform/security-lab
export TF_VAR_my_ip=$(curl -s https://checkip.amazonaws.com)
terraform apply -var scenario=open          # or sg-blocked, nacl-blocked

# Requests and replies, without the account ID or your address. Logs arrive some minutes late
aws logs tail /devops-lab/flow-logs --since 1h --format short |
  awk -v ip="$TF_VAR_my_ip" '$5==ip {print $1, "request", $14} $6==ip {print $1, "reply  ", $14}' | sort

terraform destroy
```

| Request | Reply | Look at |
|---|---|---|
| `ACCEPT` | `ACCEPT` | The network is fine. Check the application |
| `REJECT` | None | Security group, then inbound NACL |
| `ACCEPT` | `REJECT` | Outbound NACL, ports 1024 to 65535 |
| `ACCEPT` | None | Server or application does not answer |
| No lines at all | | Wrong address, route, or logs not delivered yet |

| `curl` says | Usually means |
|---|---|
| Timeout (exit 28) | Packets are dropped: SG, NACL or route |
| Connection refused (exit 7) | The host answered, but nothing listens on the port |

More detail: [Security groups and NACLs](../modules/04-aws-fundamentals/security-groups-and-nacls.md)
