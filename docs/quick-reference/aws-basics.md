# AWS Basics

```bash
aws --version                                        # 2.32.0 or newer for "aws login"
curl -s https://ec2.us-east-1.amazonaws.com/ping     # is the endpoint reachable?
dig +short ec2.us-east-1.amazonaws.com               # does the Region name exist?
aws s3 ls --no-sign-request s3://noaa-ghcn-pds/      # read a public bucket without an identity
```

| Error | Look at |
|---|---|
| Could not resolve host | Spelling of the Region, DNS |
| Timeout | Network, firewall |
| `MissingAuthenticationToken` | No credentials |
| `AccessDenied` | IAM policy |
| Resource is missing | The selected Region |

| Scope | Examples |
|---|---|
| Global | IAM, Route 53, CloudFront |
| Region | VPC, S3 bucket, ECR |
| AZ | Subnet, EC2 instance, EBS disk |

More detail: [AWS mental model](../modules/04-aws-fundamentals/aws-mental-model.md)
