# Module 04: VPC

Milestone 4.4. Practised on 2026-12-26 and 2026-12-27. Cost: $0. The network stays for milestones 4.5 to 4.7.

## 1. Overview

We built the network for the store: two public and two private subnets in two Availability Zones, with a free private route to S3. Then we deleted a route by hand and let Terraform repair it.

## 2. Concepts

| Term | Meaning |
|---|---|
| VPC | Our own private network in one Region |
| Subnet | A part of the VPC, in exactly one AZ. AWS keeps five addresses of each |
| Route table | Decides where packets go. The most specific route wins |
| `local` route | Every subnet reaches every other subnet. Always there |
| Internet gateway | Connects the VPC to the internet. No hourly charge |
| Gateway endpoint | A free, private route to S3 or DynamoDB |
| Drift | AWS no longer matches the code |

**A subnet is public only because its route table sends `0.0.0.0/0` to an internet gateway.** The name does nothing. To be reached from the internet, a server also needs a public IP and an open security group.

### How private servers reach the internet

| Option | Cost, `us-east-1` | Use |
|---|---|---|
| NAT gateway | $0.045 per hour and $0.045 per GB | Production, usually one per AZ |
| NAT instance | A small server that we maintain | Low budgets |
| Gateway endpoint | Free | Only S3 and DynamoDB |
| Interface endpoint | About $0.01 per hour and AZ, plus data | Private access to one AWS service |

We have no NAT gateway: a forgotten one costs about $32 a month.

## 3. Architecture

```mermaid
flowchart TB
    I[Internet] <--> G[Internet gateway]
    subgraph V[VPC 10.20.0.0/16]
        subgraph A[us-east-1a]
            PA[public-a<br/>10.20.0.0/24]
            RA[private-a<br/>10.20.10.0/24]
        end
        subgraph B[us-east-1b]
            PB[public-b<br/>10.20.1.0/24]
            RB[private-b<br/>10.20.11.0/24]
        end
        E[S3 gateway endpoint]
    end
    G <--> PA & PB
    PA & PB & RA & RB --> E --> S3[S3]
```

The load balancer will use the public subnets. Services and databases go into the private ones.

## 4. Configuration

Files: [infrastructure/terraform/network](../../../infrastructure/terraform/network/)

| Setting | Why |
|---|---|
| `for_each` over one list | All subnets are made the same way |
| `map_public_ip_on_launch = false` | A server gets a public IP only when we ask for it |
| Filter `opt-in-not-required` | Leaves out Local Zones |
| `aws_default_security_group` without rules | A resource that uses the default group by mistake is closed |

## 5. Commands

See [VPC](../../quick-reference/vpc.md).

## 6. What the tests showed

| Test | Result |
|---|---|
| Free addresses in each subnet | 251 of 256 |
| Route `0.0.0.0/0` | Only in the public table |
| Internet route deleted by hand | The plan offered `1 to add` and repaired it |
| Wrong tag corrected | 10 resources changed in place |
| Wrong AZ corrected | Subnet and association replaced: 2 added, 2 destroyed |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| Lists of subnets and routes were empty | `versions.tf` was copied and still had `Stack = "account"` | Correct the tag. An empty list does not prove that nothing exists |
| Both private subnets were in `us-east-1a` | Wrong zone number in the list | Correct it. The subnet was replaced, because it cannot move |

**"No changes" means that AWS matches the code, not that the code is right.** We found both mistakes by looking at the real result.

## 8. Security

- Databases belong in private subnets, without a route from the internet.
- The default security group has no rules.
- A replaced subnet is only harmless while it is empty. Always look for `must be replaced` in a plan.

## 9. Quick revision

- Region: VPC. AZ: subnet.
- Public subnet: route to an internet gateway.
- One AZ fails: the store survives only if every layer also exists in the second one.
- A missing route gives a timeout, not a refusal.
- Changing a tag: in place. Changing the AZ of a subnet: replaced.

Sources: [Gateway endpoints for S3](https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html), [VPC pricing](https://aws.amazon.com/vpc/pricing/)
