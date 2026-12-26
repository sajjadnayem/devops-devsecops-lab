# Module 04: AWS Mental Model

Milestone 4.1. Practised in the Codespace on 2026-12-26, without an AWS login. Cost: $0.

## 1. Overview

AWS is a set of web APIs. The console, the CLI and Terraform all send HTTPS requests to it. We called some of these APIs without an account, to see where each kind of failure happens.

## 2. Concepts

| Term | Meaning |
|---|---|
| Region | A separate geographic area, such as `us-east-1`. AWS listed 40 in December 2026 |
| Availability Zone (AZ) | One or more data centres in a Region, with their own power and network |
| Edge location | A small site near users, used by CloudFront and Route 53 |
| Endpoint | The DNS name of one service in one Region, such as `ec2.us-east-1.amazonaws.com` |
| Service quota | A limit per account, often per Region. It can block a launch even when credits are left |
| Control plane | Makes changes: create, update, delete |
| Data plane | Does the daily work: serves files, checks permissions, runs servers |

### Scope: where to look, and what fails together

| Scope | Examples |
|---|---|
| Global | IAM, Route 53, CloudFront |
| Region | VPC, S3 bucket, ECR repository |
| AZ | Subnet, EC2 instance, EBS disk |

The control plane of IAM is in `us-east-1`. If it fails, changing a role may not work, but existing permissions are still checked in every Region.

### Shared responsibility

| Service | AWS takes care of | We take care of |
|---|---|---|
| EC2 | Buildings, hardware, hypervisor | Operating system, patches, firewall, application, data |
| RDS, Fargate | Also the operating system | Access, network rules, configuration, data |
| S3 | Also the storage software | Who can read the bucket, and the data |

## 3. Architecture

```mermaid
flowchart TB
    subgraph G[Global]
        IAM[IAM]
        CF[CloudFront and Route 53<br/>at edge locations]
    end
    subgraph R[Region us-east-1]
        S3[S3, ECR]
        subgraph A[AZ a]
            E1[Server and its EBS disk]
        end
        subgraph B[AZ b]
            E2[Server and its EBS disk]
        end
    end
    CF --> E1 & E2
    IAM -.->|permissions| R
```

An EBS disk stays in its AZ. If that AZ fails, a server elsewhere cannot attach it. Plan for this with copies in two AZs, or with snapshots, which are stored in the Region.

## 4. Workflow of one request

```mermaid
flowchart LR
    N[Find the endpoint<br/>DNS] --> C[Connect<br/>TCP and TLS] --> I[Who are you?<br/>signature] --> P[Are you allowed?<br/>IAM policy] --> D[Do it]
```

| Error | Step that failed |
|---|---|
| Could not resolve host | Region name or DNS |
| Timeout | Network or firewall |
| `MissingAuthenticationToken` | No credentials were sent |
| `AccessDenied` | The identity is known, but no policy allows the action |

## 5. Configuration

We plan to use `us-east-1`: usually among the cheapest Regions, with the widest choice of services. Latency does not matter for our labs.

## 6. Commands

See [AWS basics](../../quick-reference/aws-basics.md).

## 7. What the tests showed

| Test | Result |
|---|---|
| CLI version | 2.44.7. `aws login` needs 2.32.0 or newer |
| `/ping` on the EC2 endpoint | `healthy`, without credentials |
| TCP connect from the Codespace | Mumbai 0.028 s, Stockholm 0.154 s, Virginia 0.208 s |
| "Who am I?" without credentials | `MissingAuthenticationToken` |
| Public bucket with `--no-sign-request` | Files listed, because the owner allows everyone |
| Global address ranges | CloudFront and Route 53 are among them |
| Region `eu-north-9`, which does not exist | `Could not resolve host` |

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| A wrong Region looks like a DNS fault | The Region is part of the host name | Check the spelling of the Region first |
| Resources seem to be missing in the console | Another Region is selected | Check the Region selector |

## 9. Security

- An endpoint can be reached by anyone. The identity check protects the account, not the network.
- One permission for "everyone" makes a bucket public. Section 7 shows how easily it is then read.
- Do not join an AWS Organization with the credit account. It can end the credits.

## 10. Quick revision

- Everything in AWS is a signed API request.
- Region: a geographic area. AZ: separate data centres inside it.
- Subnets, servers and EBS disks belong to one AZ.
- `MissingAuthenticationToken`: no identity. `AccessDenied`: identity without permission.
- AWS secures the cloud. We secure what we put in it.

Sources: [AWS global infrastructure](https://aws.amazon.com/about-aws/global-infrastructure/), [Global services](https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/global-services.html), [`aws login`](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html)
