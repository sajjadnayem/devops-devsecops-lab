# Module 04: EC2

Milestone 4.6. Practised on 2026-12-29 and 2027-01-02. Estimated cost: under $0.06.

## 1. Overview

We ran one server with no inbound rules and no SSH key. We tested IMDSv2, then replaced the whole server and kept the data on a separate disk.

## 2. Concepts

| Term | Meaning |
|---|---|
| AMI | The disk template a server starts from. It belongs to one Region |
| EBS | A network disk in one AZ. It can outlive the server |
| User data | A script that runs as root, by default only on the first boot |
| IMDS | `169.254.169.254`. A server reads its own details and its role's credentials there |
| IMDSv2 | The same service, but it requires a token first |
| Instance profile | Attaches an IAM role to a server, so no keys are stored on it |

| Failed status check | Who fixes it |
|---|---|
| System | AWS. Or stop and start, which usually moves the server to a new host |
| Instance | We do: boot, operating system or network configuration |
| Attached EBS | AWS or we do: wait, replace the disk, or stop and start |

These checks do not test the application. nginx can be down while all three pass.

## 3. Architecture

```mermaid
flowchart LR
    C[Codespace] -->|HTTPS| S[Systems Manager]
    E[EC2 in public-a<br/>no inbound rules] -->|outbound 443| S
    E --- R[Root disk, 8 GB<br/>deleted with the server]
    E --- D[Data disk, 1 GB<br/>separate resource]
```

## 4. Configuration

Files: [infrastructure/terraform/compute](../../../infrastructure/terraform/compute/)

| Setting | Why |
|---|---|
| `http_tokens = "required"` | Only IMDSv2 works |
| `http_put_response_hop_limit = 1` | Normally keeps containers on a bridge network away from the server's credentials |
| `depends_on` the outbound rule | User data needs port 443 at boot, and it does not try again |
| `user_data_replace_on_change = true` | A changed script creates a new server, so the script really runs |
| Data disk as its own `aws_ebs_volume` | Replacing the server does not delete it |
| Disk AZ read from the subnet | A disk attaches only to a server in the same AZ |
| `cpu_credits = "standard"` | No extra charge for CPU bursts |

## 5. Commands

See [EC2](../../quick-reference/ec2.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| Status checks | System, instance and EBS: `ok` |
| IMDS without a token | `401` |
| IMDS with a token | Instance type and role name |
| `terraform apply -replace` | 2 added, 2 destroyed: the server and the disk attachment |
| Page on the new server | New first-boot time, so user data ran again |
| File on the data disk | Still there after the replacement |
| Stop and start | New public IP, same first-boot time: the root disk was kept and user data did not run again |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `UnauthorizedOperation` for `assumed-role/devops-lab-server` | The commands ran on the server, so the AWS CLI used the server's role | Read the prompt, and leave the server first |
| The script printed `same IP`, but nothing had restarted | Both lookups failed, and two empty values are equal | Check that the values are not empty before comparing them |

## 8. Security

- The server's role may only talk to Systems Manager. It could not stop itself, which is least privilege working.
- Never print the full `iam/security-credentials/<role>` path. It returns real temporary credentials.
- Never put secrets in user data. Anyone who can read the instance settings can read it.
- AWS error messages contain the account ID. Remove it before sharing them.

## 9. Quick revision

- Servers are replaceable. Data lives on a separate disk.
- The root disk is deleted with the server. A stopped server still pays for its disks.
- `mkfs` erases a disk: run `blkid` first, and format only an empty one.
- `/dev/sdf` appears as `nvme1n1` on this server.

Sources: [Status checks](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitoring-system-instance-status-check.html), [T3 prices](https://aws.amazon.com/ec2/instance-types/t3/), [IPv4 price](https://aws.amazon.com/vpc/pricing/)
