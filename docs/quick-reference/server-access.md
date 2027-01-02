# Server access

```bash
# Codespace, in infrastructure/terraform/compute
export AWS_REGION=us-east-1
ID=$(terraform output -raw instance_id)

aws ssm start-session --target "$ID"               # a shell

# Port 80 of the server on localhost:9090. Leave it open and use a second terminal
aws ssm start-session --target "$ID" \
  --document-name AWS-StartPortForwardingSession \
  --parameters '{"portNumber":["80"],"localPortNumber":["9090"]}'
curl localhost:9090

# Who started a session? New events can take about 15 minutes
aws cloudtrail lookup-events --max-results 10 --output json \
  --lookup-attributes AttributeKey=EventName,AttributeValue=StartSession \
  --query 'Events[].CloudTrailEvent' |
  jq -r '.[] | fromjson | [.eventTime, (.requestParameters.documentName // "shell"), (.errorCode // "ok")] | @tsv'
```

| `TargetNotConnected`? Check | How |
|---|---|
| The server is running | `aws ec2 describe-instance-status --instance-ids "$ID"` |
| Outbound 443 | `terraform plan` shows a missing rule |
| The role | `AmazonSSMManagedInstanceCore` is attached |
| The agent | It needs a minute or two after a boot |

More detail: [Server access](../modules/04-aws-fundamentals/server-access.md)
