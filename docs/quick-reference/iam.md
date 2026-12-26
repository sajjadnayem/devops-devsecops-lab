# IAM

```bash
# In infrastructure/terraform/account: get temporary keys for the role
CREDS=$(aws sts assume-role --role-arn "$(terraform output -raw trail_reader_arn)" \
  --role-session-name lab --query Credentials --output json)

# Run one command as the role, and hide the account ID
as_reader() {
  AWS_ACCESS_KEY_ID=$(jq -r .AccessKeyId <<<"$CREDS") \
  AWS_SECRET_ACCESS_KEY=$(jq -r .SecretAccessKey <<<"$CREDS") \
  AWS_SESSION_TOKEN=$(jq -r .SessionToken <<<"$CREDS") \
  "$@" 2>&1 | sed -E 's/[0-9]{12}/ACCOUNT/g'
}
as_reader aws sts get-caller-identity --query Arn --output text
unset CREDS                              # when finished

# Refused calls of one kind
aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=ListUsers \
  --query 'Events[].CloudTrailEvent' --output json |
  jq -r '.[] | fromjson | select(.errorCode) | [.eventTime, .eventName, .errorCode, .userIdentity.arn] | @tsv'

# Is anything shared outside the account?
A=$(aws accessanalyzer list-analyzers --query 'analyzers[0].arn' --output text)
aws accessanalyzer list-findings --analyzer-arn "$A" --query 'length(findings)'
```

| `AccessDenied` ends with | Look at |
|---|---|
| `no identity-based policy allows` | Permissions policy of the user or role |
| `no permissions boundary allows` | The boundary |
| `explicit deny in a resource-based policy` | Policy of the bucket or other resource |

| Policy | Answers |
|---|---|
| Trust | Who may assume the role? |
| Permissions | What may it do? |
| Boundary | What is the most it can ever do? |

More detail: [IAM](../modules/04-aws-fundamentals/iam.md)
