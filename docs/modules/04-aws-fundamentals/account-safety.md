# Module 04: Account Safety

Milestone 4.2. Practised on 2026-12-26. Permanent resources: two budgets, one trail and its S3 bucket.

## 1. Overview

Before anything is created in AWS, we protect the account, sign in without permanent keys, set cost alerts and record who does what.

## 2. Concepts

| Term | Meaning |
|---|---|
| Root user | The owner. No policy inside the account can limit it, so it is used only for rare account tasks |
| MFA | A second proof at sign-in, such as a passkey or a code from an app |
| Access key | A permanent key pair for the API. We do not create any |
| Temporary credentials | Keys that expire. `aws login` refreshes them for up to 12 hours |
| Budget | Sends an email at a limit. It does not stop anything |
| CloudTrail event history | The last 90 days of changes in one Region. Always on, free |
| Trail | Saves the same events as files in S3, from all Regions |

Companies normally use IAM Identity Center instead of IAM users. We skip it, because its usual setup needs an AWS Organization, which can end the credits.

## 3. Architecture

```mermaid
flowchart LR
    R[Root user<br/>MFA, no keys] -.->|rare tasks only| A[AWS account]
    U[Daily user<br/>MFA, no keys] -->|aws login| C[Temporary credentials<br/>in the Codespace]
    C --> T[CLI and Terraform] --> A
    A --> CT[CloudTrail] --> S3[Private S3 bucket]
    A --> B[Budgets] --> M[Email]
```

## 4. Configuration

Files: [infrastructure/terraform/account](../../../infrastructure/terraform/account/)

| Setting | Why |
|---|---|
| `include_credit = false` | With credits included, the cost looks like $0 until they run out, and no alert comes |
| `FORECASTED` | Warns before the limit is reached |
| `is_multi_region_trail = true` | An attacker may use a Region we never look at |
| `enable_log_file_validation = true` | Shows whether a log file was changed or deleted |
| `aws:SourceArn` in the bucket policy | Only our trail may write to the bucket |
| `terraform.tfvars` | Holds the email address. Git ignores it |

These resources stay after a session. They belong to the account, not to a lab.

| Resource | Cost |
|---|---|
| Two budgets without actions | Free |
| First copy of management events | Free |
| S3 storage and requests | Expected to be a few cents a month |

## 5. Commands

See [AWS basics](../../quick-reference/aws-basics.md).

## 6. What the checks showed

| Check | Result |
|---|---|
| Root: MFA, access keys | On, none |
| Daily user: MFA, access keys | On, none |
| Sign-in from the Codespace | Works with temporary credentials |
| EC2 instances in 17 enabled Regions | None |
| `terraform apply` | 7 resources created |
| Trail status | Logging, no delivery error |
| First log files | Delivered within 14 minutes of creating the trail |
| Event `CreateTrail` | Shows the daily user, not root |
| Budgets | $10 a month and $80 a year |
| `terraform plan` after the apply | No changes |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `NoSuchEntity` for `lab-admin` | The user has another name | Use the name shown by `aws sts get-caller-identity` |
| The plan was valid, but the trail was called `tail` and the tags were misspelled | `terraform validate` checks the syntax, not the intention | Read names, tags and the resource count in the plan before the apply |
| The bucket policy shows `(known after apply)` | It contains the bucket name, which AWS has not created yet | Check the policy in the code: who, which action, `Allow` or `Deny` |

## 8. Security

- The daily user has administrator rights. Milestone 4.3 looks at smaller permissions.
- Approve an `aws login --remote` request only if you started it yourself.
- Never share the sign-in URL, the code or the account ID.
- The Terraform state and saved plans contain the account ID and the email address. Git ignores both. The state exists only in the Codespace until milestone 5.3.
- The account also has an older budget that was made by hand. It is not managed by Terraform.

## 9. Quick revision

- Root: MFA on, no keys, not for daily work.
- A budget warns. It does not stop spending.
- Leave credits out of the budget, or it stays silent.
- CloudTrail answers: who did what, when and from where?

Sources: [Root MFA](https://docs.aws.amazon.com/IAM/latest/UserGuide/enable-fido-mfa-for-root.html), [AWS Budgets pricing](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/), [CloudTrail pricing](https://aws.amazon.com/cloudtrail/pricing/)
