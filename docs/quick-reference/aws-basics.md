# AWS Basics

```bash
aws --version                                        # 2.32.0 or newer for "aws login"
curl -s https://ec2.us-east-1.amazonaws.com/ping     # is the endpoint reachable?
dig +short ec2.us-east-1.amazonaws.com               # does the Region name exist?
aws s3 ls --no-sign-request s3://noaa-ghcn-pds/      # read a public bucket without an identity
```

```bash
aws login --remote                                   # temporary credentials, up to 12 hours
aws sts get-caller-identity --query Arn --output text | sed -E 's/[0-9]{12}/ACCOUNT/'   # who am I?

# Root: MFA should be 1, access keys 0
aws iam get-account-summary --query 'SummaryMap.{RootMFA:AccountMFAEnabled,RootKeys:AccountAccessKeysPresent}'

# EC2 instances in every enabled Region
aws ec2 describe-regions --query 'Regions[].RegionName' --output text | tr '\t' '\n' |
  xargs -P 8 -I{} sh -c 'echo "{} $(aws ec2 describe-instances --region {} --query "length(Reservations)" --output text)"' | sort
```

```bash
# Is the trail working? Logging true, Error null
aws cloudtrail get-trail-status --name devops-lab-trail --query '{Logging:IsLogging,Error:LatestDeliveryError}'

# Who did this? Event history, last 90 days, one Region
aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=CreateTrail \
  --query 'Events[].[EventTime,EventName,Username]' --output table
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

More detail: [AWS mental model](../modules/04-aws-fundamentals/aws-mental-model.md), [account safety](../modules/04-aws-fundamentals/account-safety.md)
