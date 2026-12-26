# VPC

```bash
# Subnets with their zone and free addresses
aws ec2 describe-subnets --filters Name=tag:Stack,Values=network \
  --query 'sort_by(Subnets,&CidrBlock)[].[Tags[?Key==`Name`]|[0].Value,CidrBlock,AvailabilityZone,AvailableIpAddressCount]' --output table

# Every route: table, destination, target
aws ec2 describe-route-tables --filters Name=tag:Stack,Values=network --output json |
  jq -r '.RouteTables[] | (.Tags|from_entries|.Name) as $n | .Routes[]
    | [$n, (.DestinationCidrBlock // .DestinationPrefixListId), .GatewayId] | @tsv'

# NAT gateways cost money every hour. Should be 0
aws ec2 describe-nat-gateways --filter Name=state,Values=available,pending --query 'length(NatGateways)'

# Read a plan before applying it
terraform plan -out=network.tfplan | grep -E 'will be|must be|Plan:'
```

| Plan says | Meaning |
|---|---|
| `updated in-place` | Safe in most cases |
| `must be replaced` | Deleted and created again. Is something using it? |
| `No changes` | AWS matches the code. The code can still be wrong |

| Symptom | Look at |
|---|---|
| Public server cannot be reached | Internet route, public IP, security group, NACL |
| Private server cannot reach S3 | Gateway endpoint in the private route table |
| Search by tag finds nothing | Spelling of the tag |

More detail: [VPC](../modules/04-aws-fundamentals/vpc.md)
