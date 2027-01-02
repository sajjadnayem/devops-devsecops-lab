# Module 04: Server access

Milestone 4.7. Practised on 2027-01-02. Estimated cost: under $0.02.

## 1. Overview

We reached a private web page through Session Manager, with no inbound rule and no SSH key. Then we broke the access on purpose, repaired it with Terraform, and found every session in CloudTrail. The bastion and Client VPN are compared on paper only.

## 2. Concepts

| Term | Meaning |
|---|---|
| SSM Agent | A program on the server. It opens an outbound HTTPS connection to AWS and waits for work |
| Session Manager | Uses that connection to give you a shell or a tunnel. IAM decides who may start one |
| Port forwarding | A port on your machine leads to a port on the server, through the session |
| Bastion | A small public server with SSH open. You jump through it to the private servers |
| Client VPN | A managed VPN. Your computer joins the VPC network |
| Drift | The real resource no longer matches the Terraform code |

| | Session Manager | Bastion | Client VPN |
|---|---|---|---|
| Open inbound port | None | 22 on the bastion | None on the servers from the internet |
| Who may enter | IAM | SSH keys | Certificates, Active Directory or SAML sign-in |
| You maintain | The agent and the role | A server: patches, keys, users | Certificates or sign-in, routes, rules |
| You reach | One server, or one port per tunnel | Whatever the bastion can reach | The networks you allow |
| Price | No extra charge on EC2 | A server and its public IP, about $0.015 per hour for a `t3.micro` | $0.10 per hour for the endpoint with one subnet, plus $0.05 per hour for each connection (Ohio example) |
| Choose it when | Operators need servers now and then | An old tool needs plain SSH | Many people need the private network all day |

## 3. Architecture

```mermaid
flowchart LR
    U[curl localhost:9090<br/>Codespace] --> P[Session Manager plugin]
    P -->|HTTPS 443| S[Systems Manager]
    A[SSM Agent on the server] -->|outbound 443| S
    A --> N[nginx, port 80]
    P -.->|StartSession is recorded| T[CloudTrail]
```

Both sides connect outwards to AWS. Nothing connects in to the server.

## 4. Configuration

The server is the one from [EC2](ec2.md), with no changes. Session Manager needs three things:

| Needs | In our code |
|---|---|
| A running agent | Already in the Amazon Linux 2023 image |
| Permission | The role with `AmazonSSMManagedInstanceCore` |
| A way out on port 443 | The outbound rule and the public subnet |

The agent must reach the `ssm`, `ssmmessages` and `ec2messages` endpoints of the Region. In production, servers sit in private subnets and reach them through interface endpoints or a NAT gateway.

## 5. Commands

See [Server access](../../quick-reference/server-access.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| Port forwarding, 80 to local 9090 | The page opened on `localhost:9090`, while the security group had no inbound rule |
| Outbound 443 rule deleted, server rebooted | `TargetNotConnected` |
| Status checks at that moment | System `ok`, instance `ok` |
| `terraform apply` | 1 added, 0 changed, 0 destroyed: only the missing rule |
| Session after the repair and a reboot | The shell opened |
| CloudTrail | Two tunnels, two shell attempts, and the failed one marked `TargetNotConnected` |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `TargetNotConnected`, but all status checks pass | The checks test the machine, not the agent's way out to AWS | Check the agent, the role and outbound 443 |
| `AWS resource not found during refresh` in Terraform | The rule was deleted outside Terraform | Read the plan, then apply it |

We rebooted after deleting the rule because a connection that is already open can outlive its rule.

## 8. Security

- No open port and no SSH key means nothing to scan and no key to leak.
- Access now depends on IAM. Limit who may call `ssm:StartSession`, and on which servers.
- CloudTrail records who started a session and when. It does not record what was typed.
- Shell sessions can be logged to S3 or CloudWatch Logs. Port forwarding and SSH sessions cannot.
- CloudTrail events contain the account ID. Remove it before sharing them.

## 9. Quick revision

- Session Manager works outwards: agent to AWS on 443.
- `TargetNotConnected` means agent, role or network. It does not mean the server is down.
- Fix drift by applying the code, not by repairing it by hand.

Sources: [Prerequisites](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-prerequisites.html), [Session logging](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-logging.html), [Systems Manager prices](https://aws.amazon.com/systems-manager/pricing/), [VPN prices](https://aws.amazon.com/vpn/pricing/)
