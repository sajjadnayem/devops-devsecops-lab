# Module 04: IAM

Milestone 4.3. Practised on 2026-12-26. Cost: $0. Permanent resources: one role, one boundary, one Access Analyzer.

## 1. Overview

The daily user can do everything, so its stolen credentials could too. We built a role that can only read the audit log, switched to it, and read the reason for each refusal.

## 2. Concepts

| Term | Meaning |
|---|---|
| User | A person or program with permanent sign-in details |
| Role | Permissions without a password. Whoever assumes it gets temporary keys from STS |
| Trust policy | On the role: who may assume it |
| Permissions policy | On a user or role: what it may do |
| Resource policy | On the resource, such as a bucket policy: who may use it |
| Permission boundary | The maximum an identity can have. It never gives rights |
| Session name | Shows in the log who used a shared role |
| Access Analyzer | Reports resources that are shared outside the account |

## 3. Architecture

```mermaid
flowchart LR
    U[Daily user] -->|1. AssumeRole| STS
    STS -->|2. checks the trust policy| R[Role: trail reader]
    STS -->|3. temporary keys, 1 hour| U
    U -->|4. request with these keys| S3[Trail bucket]
    P[Permissions policy] & B[Boundary] -.-> R
    BP[Bucket policy] -.-> S3
```

## 4. How AWS decides

```mermaid
flowchart TD
    A[Request] --> B{Explicit Deny<br/>anywhere?}
    B -->|yes| X[Denied]
    B -->|no| C{Allowed by<br/>a policy?}
    C -->|no| X
    C -->|yes| D{Boundary set, and<br/>does it allow this?}
    D -->|set, does not allow| X
    D -->|allows, or not set| Y[Allowed]
```

This is simplified. Some resource policies and Organization rules add more steps.

## 5. Configuration

File: [iam.tf](../../../infrastructure/terraform/account/iam.tf)

| Setting | Why |
|---|---|
| `Principal` ends in `:root` | The whole account, not the root user. The caller also needs its own `sts:AssumeRole` permission |
| `max_session_duration = 3600` | Stolen keys work for one hour at most |
| `s3:ListBucket` on the bucket | Listing is an action on the bucket |
| `s3:GetObject` on `/AWSLogs/*` | Reading is an action on the files |
| `permissions_boundary` | Even a policy that is too wide cannot give more than reading S3 |

## 6. Commands

See [IAM](../../quick-reference/iam.md).

## 7. What the tests showed

| Test | Result | End of the error |
|---|---|---|
| Role lists the logs | Works | |
| Role writes a file | Refused | `no identity-based policy allows` |
| Role lists users, allowed by its policy | Refused | `no permissions boundary allows` |
| The same, after removing the permission | Refused | `no identity-based policy allows` |
| Administrator uses HTTP | Refused | `explicit deny in a resource-based policy` |
| Refused `ListUsers` in CloudTrail | Found, with the role and session name | |
| Findings of Access Analyzer | 0 | |

- **The end of the error names the policy to look at.**
- The removed permission was gone for keys that had been issued before. AWS checks the current policies on every request.
- The refused file upload is not in our log. Reading and writing S3 files are data events, which cost extra.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `Saved plan is stale` | The state changed after the plan was saved, for example because it was already applied | Make a new plan, read it, apply that one |

## 9. Security

- Give a role only the actions and resources it needs. Avoid `"*"` for both.
- Never trust `"*"` in a trust policy.
- Never print temporary keys. They work until they expire.
- Stolen role keys: take the permissions away first. This also affects sessions that are already open.
- The daily user still has administrator rights, because Terraform creates all kinds of resources with it.

### Cross-account roles (study)

The other account goes into the trust policy, and its user also needs `sts:AssumeRole` for our role. For an outside vendor, add a condition with an `ExternalId`. It prevents the vendor from being tricked into using our role for another customer.

## 10. Quick revision

- Trust policy: who. Permissions policy: what. Boundary: at most.
- An explicit `Deny` always wins. Without an `Allow`, the answer is no.
- A role has no password and gives temporary keys.
- `ListBucket` belongs to the bucket, `GetObject` to the files.

Sources: [Policy evaluation](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html), [Access denied messages](https://docs.aws.amazon.com/IAM/latest/UserGuide/troubleshoot_access-denied.html), [Permission boundaries](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html)
