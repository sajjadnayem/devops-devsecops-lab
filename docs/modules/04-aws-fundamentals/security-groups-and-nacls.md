# Module 04: Security groups and NACLs

Milestone 4.5. Practised on 2026-12-28. Estimated cost: under $0.04. The lab was destroyed and the cleanup verified.

## 1. Overview

We ran one small web server in `public-a` and blocked it in two ways. From outside, both failures were the same timeout. VPC Flow Logs showed the difference.

## 2. Concepts

| | Security group (SG) | Network ACL (NACL) |
|---|---|---|
| Protects | A network interface | A whole subnet |
| Memory | Stateful: replies pass automatically | Stateless: replies need their own rule |
| Rules | Allow only, all are evaluated | Allow and deny, lowest number first |
| Use in production | Main firewall | Coarse extra layer, often left at default |

| Term | Meaning |
|---|---|
| Ephemeral port | The random high port of the client. Replies go there |
| VPC Flow Logs | Records of who talked to whom, with `ACCEPT` or `REJECT`. Never the content |

## 3. Architecture

```mermaid
flowchart LR
    C[Codespace] -->|request to 8080| N1[NACL inbound] --> S[Security group] --> W[Web server]
    W -->|reply to port 1024-65535| N2[NACL outbound] --> C
    W -.-> F[Flow log] -.-> L[CloudWatch log group]
```

## 4. Configuration

Files: [infrastructure/terraform/security-lab](../../../infrastructure/terraform/security-lab/)

| Setting | Why |
|---|---|
| Own stack, reads the VPC with `data` blocks | Destroying the lab cannot touch the network |
| `scenario` variable | Removes exactly one rule, so each failure has one known cause |
| SG without an outbound rule | Proves that the SG is stateful |
| `my_ip` passed as a variable | Only the Codespace gets in, and the address stays out of Git |
| `http_tokens = "required"` | Enforces IMDSv2 |
| `retention_in_days = 1` | Logs do not pile up |

## 5. Commands

See [Security groups and NACLs](../../quick-reference/security-groups-and-nacls.md).

## 6. What the tests showed

| Scenario | `curl` | Request | Reply |
|---|---|---|---|
| Open | Page loaded | `ACCEPT` | `ACCEPT` |
| SG rule removed | Timeout expected | `REJECT` | None |
| Outbound NACL rule removed | Timeout, exit 28 | `ACCEPT` | `REJECT` |

**A rejected reply to an accepted request points to the NACL.** An SG never blocks that reply.

A rejected request alone does not name the firewall: a missing inbound NACL rule looks the same as a missing SG rule. Check both.

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `code` failed with `connect ENOENT ...sock` | The terminal pointed to an old VS Code socket | Open the files from the Explorer |
| `validate` passed, but the plan was empty | The three files were still empty on disk | Check with `wc -l *.tf`. An empty configuration is valid |
| Flow logs of the last test were missing | AWS collects and delivers them with a delay of some minutes | Wait, then read again |

## 8. Security

- Open a port only to the addresses that need it, never to `0.0.0.0/0` for administration.
- Use the SG as the main firewall. Add NACL rules only for a clear reason, such as blocking an address range.
- The flow log role can write to one log group only.
- Flow logs contain IP addresses and the account ID. Do not paste them into public places.

## 9. Quick revision

- SG: stateful, network interface, allow only.
- NACL: stateless, subnet, allow and deny, in number order.
- Custom NACL: remember the outbound rule for ports 1024 to 65535.
- Dropped traffic gives a timeout. `Connection refused` means that a host answered, but nothing listens on the port.

Sources: [Flow log records](https://docs.aws.amazon.com/vpc/latest/userguide/flow-log-records.html), [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/)
