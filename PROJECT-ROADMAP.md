# DevOps & DevSecOps Learning Roadmap

**Current module:** 04, AWS Fundamentals
**Next milestone:** 4.8, after the last outputs of 4.6 and 4.7
**AWS spending limit:** $80 for the whole project, under $0.10 spent so far (estimated)
**AWS deadline:** 18 March 2027. Decide about the Paid plan by 1 March 2027

## How to read this file

- A box is ticked only after the milestone works, you can explain it, and it is documented.
- Module status is one of: Not Started, In Progress, Completed.
- Sessions are estimates of about two hours of your own practice each. Adjust them as we learn your pace.
- Each milestone shows where it runs:

| Tag | Meaning |
|---|---|
| **L** | Light workspace: a 2-core, 8 GB GitHub Codespace. Free within the monthly quota |
| **C** | Heavy workspace: a 4-core, 16 GB Codespace. Free, but uses the quota twice as fast |
| **A** | AWS. Spends credits |
| **S** | Study or simulation, because the real thing is too expensive, too risky or needs physical equipment |

## Overview

| # | Module | Sessions | AWS cap | Status |
|---|---|---|---|---|
| 01 | Project Foundation | 4 | $0 | Completed |
| 02 | Application Architecture | 10 | $0 | Completed |
| 03 | Linux Internals, Docker and Containerization | 12 | $0 | Completed |
| 04 | AWS Fundamentals | 8 | $4 | In Progress |
| 05 | Terraform | 8 | $4 | Not Started |
| 06 | Ansible | 5 | $2 | Not Started |
| 07 | CI/CD Pipeline | 8 | $2 | Not Started |
| 08 | Kubernetes and EKS | 18 | $12 | Not Started |
| 09 | GitOps and Progressive Delivery | 7 | $4 | Not Started |
| 10 | Monitoring and Observability | 8 | $3 | Not Started |
| 11 | DevSecOps | 13 | $5 | Not Started |
| 12 | Cloudflare | 6 | $3 | Not Started |
| 13 | Advanced AWS Services | 9 | $10 | Not Started |
| 14 | Enterprise and Hybrid Networking | 7 | $8 | Not Started |
| 15 | SRE and Resilience | 8 | $5 | Not Started |
| 16 | Security Operations and Zero Trust | 7 | $2 | Not Started |
| 17 | Production Readiness | 5 | $5 | Not Started |
| | **Total** | **143** | **$69** | $11 held in reserve |

Modules 14 to 16 were added to hold your own topic list. Production Readiness moved from 14 to 17 so that it still comes last.

---

## Module 01: Project Foundation

- [x] 1.1 Choose the base project (done: AWS Retail Store), approve the decisions (done), and answer the knowledge check (**L**)
- [x] 1.2 Record AWS plan type, account age and credit expiry date (**L**)
- [x] 1.3 Create the GitHub repository and install the Codespaces extension in VS Code (**L**)
- [x] 1.4 Write a dev container that installs the tools, and check Docker works in the Codespace (**L**)
- [x] 1.5 Protect the GitHub repository: branch protection, `.gitignore` and a Gitleaks pre-commit hook (**L**)
- [x] 1.6 Create the notes index in `docs/quick-reference/` and write the first note on GitHub (**L**)
- [x] 1.7 Draw the first threat model of the application (**L**)
- [x] 1.8 Module review and knowledge check

Status: Completed on 2026-12-23, by the learner's decision. Carried over from the [module review](docs/modules/01-project-foundation/module-review.md): the nine questions and the practical check, to be used as recall during Module 02, and the AWS plan type and account opening date, needed before Module 04.

## Module 02: Application Architecture

- [x] 2.1 Import the Retail Store source at a pinned commit, with its licence, and run it with in-memory storage (**L**)
- [x] 2.2 Read each service: APIs, configuration, health endpoints. Connect MariaDB, DynamoDB Local and PostgreSQL, and follow a migration (**L**)
- [x] 2.3 Identity service: authentication, JWT, roles (**L**)
- [x] 2.4 Service-to-service calls from checkout to orders: timeouts, retries, circuit breaker, idempotency (**L**)
- [x] 2.5 Wallet service: simulated payments with a double-entry ledger, called from checkout (**L**)
- [x] 2.6 Redis: checkout sessions, expiry, caching, cache invalidation (**L**)
- [x] 2.7 RabbitMQ: notification worker, durable queues, acknowledgements, retries, dead-letter queue (**L**)
- [x] 2.8 Kafka: outbox pattern, partitions, consumer groups, replay. Compare with RabbitMQ (**L**)
- [x] 2.9 React account app and Nginx gateway (**L**)
- [x] 2.10 Structured logs, correlation IDs, API schema validation, feature flags (**L**)
- [x] 2.11 Run the existing tests, and add unit, integration and contract tests for our services (**L**)
- [x] 2.12 Module review: trace one order through every component

Status: Completed on 2026-12-24. From 2.4 on, Claude wrote and tested the code and the knowledge checks were skipped, by the learner's decision. See the [module review](docs/modules/02-application-architecture/module-review.md) for open points.

## Module 03: Linux Internals, Docker and Containerization

- [x] 3.1 Linux core: processes, signals, systemd, file permissions, logs (**L**)
- [x] 3.2 Linux diagnostics: `top`, `vmstat`, `iostat`, `ss`, `strace`, load, memory pressure (**L**)
- [x] 3.3 Build a container by hand: namespaces, cgroups, veth pairs, bridge (**L**)
- [x] 3.4 Dockerfiles, layers, cache, container lifecycle, PID 1 and graceful shutdown (**L**)
- [x] 3.5 Multi-stage builds, distroless images, image size reduction (**L**)
- [x] 3.6 Docker networking and embedded DNS (**L**)
- [x] 3.7 Volumes, bind mounts, backup and restore (**L**)
- [x] 3.8 Full Docker Compose stack with profiles, health checks and memory limits (**L**)
- [x] 3.9 Container security: non-root, capabilities, read-only filesystem, Trivy scan, private registry (**L**)
- [x] 3.10 Scripting drill: log parsing, sorting and text processing in Bash and Python. Also: Python basics, JSON and YAML, API calls, error handling, and three operations scripts (5xx errors, slow requests, certificate expiry) (**L**)
- [x] 3.12 Linux networking: subnets and CIDR, IPv6, routing tables, TCP and TLS handshakes, `/etc/hosts` and `/etc/resolv.conf`, `iptables` and `nftables`, `tcpdump`, `traceroute` (**L**)
- [x] 3.13 Linux administration and container internals: packages, users and `sudo`, disks and mounts, `lsof`, `dmesg`, file descriptor limits, OverlayFS, OCI, containerd and CRI-O, Buildx multi-architecture builds, seccomp, AppArmor and SELinux (**L**)
- [x] 3.11 Break-and-fix lab and module review. Also: full disk, zombie process, DNS failure, RabbitMQ backlog, Kafka consumer lag, memory leak

Status: Completed on 2026-12-26. See the [module review](docs/modules/03-linux-and-containers/module-review.md) for open points.

## Module 04: AWS Fundamentals

You will run Terraform that is already written, and read it as we go. Module 05 teaches you to write it.

- [x] 4.1 AWS mental model: Regions, Availability Zones, APIs, shared responsibility. Also: edge locations, global and regional services, service quotas (**L**)
- [x] 4.2 Account safety: root MFA, Budgets alerts, Cost Explorer, CloudTrail (**A**)
- [x] 4.3 IAM: users, roles, policies, evaluation logic, STS, temporary credentials. Also: resource and trust policies, permission boundaries, Access Analyzer, cross-account roles (study) (**A**)
- [x] 4.4 VPC: subnets, route tables, internet gateway, NAT gateway and its alternatives (**A**)
- [x] 4.5 Security groups and NACLs: stateful against stateless, with a debugging exercise (**A**)
- [ ] 4.6 EC2: AMI, EBS, user data, IMDSv2, status checks (**A**)
- [ ] 4.7 Access: SSM Session Manager compared with a bastion and Client VPN (**A**)
- [ ] 4.8 S3: policies, versioning, encryption, lifecycle rules, public access block. Also: storage classes, replication, access points, event notifications, Object Lock (study) (**A**)
- [ ] 4.9 ECR: push an image, scanning, lifecycle policy (**A**)
- [ ] 4.10 CloudWatch basics and a cleanup-verification script (**A**)
- [ ] 4.11 Module review

Status: In Progress. 4.1 to 4.4 completed on 2026-12-27. The knowledge checks for 4.3 and 4.4 were skipped, by the learner's decision. 4.5 completed on 2026-12-29, its knowledge check was skipped too. 4.6 was practised and documented on 2026-12-29. 4.7 was practised and documented on 2027-01-02. Open for both: the output of the stop and start test and of the port forwarding test.

## Module 05: Terraform

- [ ] 5.1 Providers, resources, data sources, plan and apply (**A**)
- [ ] 5.2 Variables, outputs, locals, expressions (**L**)
- [ ] 5.3 State, and a remote S3 backend with native locking (**A**)
- [ ] 5.4 Modules: rebuild the Module 04 VPC as your own module. Also: test it with `terraform test` (**A**)
- [ ] 5.5 Workspaces compared with per-environment directories (**L**)
- [ ] 5.6 Import, `moved` blocks, lifecycle rules, drift (**A**)
- [ ] 5.7 State recovery drill: stuck lock, corrupted state, lost state (**A**)
- [ ] 5.8 Security: sensitive values, Checkov, `trivy config` (**L**)
- [ ] 5.9 One-command create, destroy and verify workflow (**A**)
- [ ] 5.10 CloudFormation: build one small stack and compare. Also: nested stacks and StackSets (study) (**A**)
- [ ] 5.11 Module review

Status: Not Started

## Module 06: Ansible

- [ ] 6.1 Inventory, ad-hoc commands, SSH configuration, idempotence (**L**, containers as hosts)
- [ ] 6.2 Playbooks, variables, templates, handlers (**L**)
- [ ] 6.3 Roles and Ansible Vault (**L**)
- [ ] 6.4 Server hardening role: SSH, firewall, updates, audit (**L**)
- [ ] 6.5 Terraform creates EC2, Ansible configures it and deploys the application (**A**)
- [ ] 6.6 Module review

Status: Not Started

## Module 07: CI/CD Pipeline

- [ ] 7.1 GitHub Actions: workflows, jobs, runners, caching, artifacts (**L**)
- [ ] 7.2 Test and lint pipeline that builds only the services that changed. Also: reusable workflows (**L**)
- [ ] 7.3 Image build with tags based on the commit SHA (**L**)
- [ ] 7.4 OIDC to AWS with no stored keys, and push to ECR (**A**)
- [ ] 7.5 First security gates: Gitleaks, Trivy, Semgrep (**L**)
- [ ] 7.6 Environments, approvals, secrets, automated deployment to EC2 (**A**)
- [ ] 7.7 Rollback, and debugging failed pipelines (**A**)
- [ ] 7.9 Git for teams: trunk-based development and Git Flow, code review, merge conflicts, tags, releases, semantic versioning (**L**)
- [ ] 7.8 Module review

Status: Not Started

## Module 08: Kubernetes and EKS

Light labs use a single-node Kind cluster, and multi-node labs use the larger Codespace.

- [ ] 8.1 Why Kubernetes: desired state, reconciliation, control plane, worker nodes (**L**)
- [ ] 8.2 Pods, Pod lifecycle, namespaces, labels, selectors. Also: annotations, init, sidecar and ephemeral containers, static Pods (**L**)
- [ ] 8.3 ReplicaSets, Deployments, rolling updates, rollback (**L**)
- [ ] 8.4 Services: ClusterIP, NodePort, LoadBalancer, headless. CoreDNS (**L**)
- [ ] 8.5 ConfigMaps and Secrets (**L**)
- [ ] 8.6 Volumes, PV, PVC, StorageClass, StatefulSets. Also: CSI drivers, mount failures (**L**)
- [ ] 8.7 Probes, requests, limits, QoS classes. Also: eviction, ResourceQuota, LimitRange (**L**)
- [ ] 8.8 Ingress, then Gateway API with Envoy Gateway (**L**)
- [ ] 8.9 DaemonSets, Jobs, CronJobs (**L**)
- [ ] 8.10 Scheduling: taints, tolerations, affinity. Also: topology spread constraints (**C**)
- [ ] 8.11 Pod networking and CNI: Calico and Cilium (**C**)
- [ ] 8.12 NetworkPolicy: default-deny ingress and egress, microsegmentation (**C**)
- [ ] 8.13 RBAC, ServiceAccounts, securityContext, Pod Security Admission. Also: audit logs (**L**)
- [ ] 8.14 Helm: package the whole application (**L**)
- [ ] 8.15 Autoscaling: HPA, VPA, Cluster Autoscaler and Karpenter concepts (**C**)
- [ ] 8.16 Operations: cordon, drain, PDB, upgrades, etcd and application backup, control-plane HA (**C**)
- [ ] 8.17 CRDs and Operators. Also: admission webhooks (**L**)
- [ ] 8.18 Troubleshooting lab: Pending, CrashLoopBackOff, ImagePullBackOff, OOMKilled, Node NotReady (**L**)
- [ ] 8.19 EKS with Terraform: node group, access, IRSA and Pod Identity (**A**)
- [ ] 8.20 EKS with ALB, and a lab on HTTP 500, 502, 503 and 504 errors (**A**)
- [ ] 8.21 Module review

Status: Not Started

## Module 09: GitOps and Progressive Delivery

- [ ] 9.1 GitOps principles, and Argo CD installation (**L**)
- [ ] 9.2 Deploy the application from Git: sync, drift, self-heal, app of apps (**L**)
- [ ] 9.3 Flux: install, compare with Argo CD (**L**)
- [ ] 9.4 Blue-green and canary with Argo Rollouts (**L**)
- [ ] 9.5 Automated rollback driven by metrics (**C**)
- [ ] 9.6 Zero-downtime deployment, including database migrations under load (**C**)
- [ ] 9.7 The full path from commit to EKS (**A**)
- [ ] 9.9 Platform engineering: internal developer platforms, golden paths, self-service environments, reusable templates (**L**)
- [ ] 9.8 Module review

Status: Not Started

## Module 10: Monitoring and Observability

- [ ] 10.1 Metrics, logs and traces. RED and USE methods (**L**)
- [ ] 10.2 Prometheus, PromQL, application metrics, Node Exporter, cAdvisor. Also: recording rules, CPU and memory profiling (**L**)
- [ ] 10.3 Grafana dashboards stored as code (**L**)
- [ ] 10.4 Alertmanager: routing, grouping, silences, useful alerts (**L**)
- [ ] 10.5 Loki with Grafana Alloy, LogQL (**L**)
- [ ] 10.6 OpenTelemetry and distributed tracing with Tempo. Compare with Jaeger. Also: trace sampling, manual and automatic instrumentation (**C**)
- [ ] 10.7 ELK stack: ship the same logs, compare with Loki (**C**)
- [ ] 10.8 Kubernetes cluster monitoring (**C**)
- [ ] 10.9 CloudWatch metrics, logs, alarms. Also: agent, dashboards, X-Ray, Container Insights and cross-account monitoring (study) (**A**)
- [ ] 10.10 Incident lab: find a hidden fault using telemetry only (**C**)
- [ ] 10.11 Module review

Status: Not Started

## Module 11: DevSecOps

- [ ] 11.1 Secure SDLC, OWASP Top 10, threat model update (**L**)
- [ ] 11.2 SAST: Semgrep and SonarQube (**C**)
- [ ] 11.3 SCA and image scanning: Trivy, Grype, Snyk. Vulnerability triage (**L**)
- [ ] 11.4 IaC and cluster scanning: Checkov, `trivy config`, Kubescape, kube-bench (**L**)
- [ ] 11.5 DAST: OWASP ZAP against our own running application. Also: authenticated scans, XSS, CSRF and SQL injection checks, security headers (**L**)
- [ ] 11.6 Supply chain: SBOM with Syft, signing with Cosign, provenance (**L**)
- [ ] 11.7 GitHub Actions hardening (**L**)
- [ ] 11.8 Policy as code: Kyverno and OPA. Reject unsigned images (**L**)
- [ ] 11.9 HashiCorp Vault: dynamic database credentials (**L**)
- [ ] 11.10 External Secrets Operator with AWS Secrets Manager and KMS. Also: Parameter Store (**A**)
- [ ] 11.11 eBPF runtime security: Falco and Tetragon, container threat detection (**C**)
- [ ] 11.12 Service mesh with Istio: mTLS, authorization policy, circuit breaker. Also: traffic splitting, retries, timeouts, fault injection (**C**)
- [ ] 11.13 The full pipeline with automated security gates (**A**)
- [ ] 11.15 Certificates and PKI: certificate authorities, issuing, renewal and rotation with cert-manager. Do this before 11.12 (**L**)
- [ ] 11.14 Module review

Status: Not Started

## Module 12: Cloudflare

Most of this needs a domain you own. It is a separate cost that AWS credits should not be relied on to cover.

- [ ] 12.1 How DNS works: resolution, record types, TTL, caching, DNSSEC (**L**)
- [ ] 12.2 Domain on Cloudflare: DNS, proxy, SSL/TLS modes. Also: origin certificates (**L**)
- [ ] 12.3 CDN and cache rules (**L**)
- [ ] 12.4 Tunnel: publish the Codespace application with no open ports (**L**)
- [ ] 12.5 Zero Trust and Access: identity in front of Grafana and Argo CD. Also: device-based access, private network routing (**L**)
- [ ] 12.6 WAF, virtual patching, rate limiting, DDoS protection, bot detection (**L**)
- [ ] 12.7 Workers, R2, Pages. Also: KV, D1, Queues, Durable Objects, Workers AI (**L**)
- [ ] 12.8 Manage all of it with Terraform (**L**)
- [ ] 12.9 Put Cloudflare in front of an AWS origin and lock the origin down (**A**)
- [ ] 12.10 Module review

Status: Not Started

## Module 13: Advanced AWS Services

- [ ] 13.1 ALB, NLB and Auto Scaling groups. Also: launch templates, scaling policies, host and path routing (**A**)
- [ ] 13.2 ECS and Fargate: deploy one service, compare with EKS (**A**)
- [ ] 13.3 RDS PostgreSQL: backups, Multi-AZ concepts, connection limits. Also: read replicas (**A**)
- [ ] 13.4 Connection pooling: PgBouncer under load in the Codespace, then RDS Proxy (**A**)
- [ ] 13.5 Aurora: architecture and comparison (**S**)
- [ ] 13.6 ElastiCache and DynamoDB. Also: partition keys, secondary indexes, streams (**A**)
- [ ] 13.7 SQS, SNS, EventBridge. Compare with RabbitMQ and Kafka (**A**)
- [ ] 13.8 Lambda and API Gateway (**A**)
- [ ] 13.9 Route 53, ACM and CloudFront. Also: routing policies, Origin Access Control, AWS WAF (**A**)
- [ ] 13.10 KMS and Secrets Manager in depth, EFS (**A**)
- [ ] 13.11 boto3 automation: find and clean up orphaned resources (**A**)
- [ ] 13.12 Module review

Status: Not Started

## Module 14: Enterprise and Hybrid Networking

These are the most expensive labs per hour. Each one is built, tested and destroyed in a single sitting.

- [ ] 14.1 Choosing between VPC Peering, PrivateLink and Transit Gateway (**S**)
- [ ] 14.2 VPC Peering, and gateway and interface endpoints (**A**)
- [ ] 14.3 PrivateLink: expose one service privately to another VPC (**A**)
- [ ] 14.4 Transit Gateway hub-and-spoke with separate route tables. Also: asymmetric routing, Transit Gateway peering (study) (**A**)
- [ ] 14.5 BGP basics with FRR containers, including failover (**L**)
- [ ] 14.6 Site-to-Site VPN from a simulated office, with BGP. Also: IKE phases 1 and 2 (**A**)
- [ ] 14.7 VPN debugging: Dead Peer Detection, tunnel drops, MTU, rekeying (**A**)
- [ ] 14.8 Direct Connect with VPN backup: design and simulated failover. Also: private, public and transit virtual interfaces, Direct Connect gateway (**S**)
- [ ] 14.9 East-West and North-South inspection: Network Firewall and GWLB (**A**, at most 2 hours)
- [ ] 14.10 Route 53 private hosted zones, Resolver rules, cross-account DNS, query limits. Also: sharing rules with AWS RAM (study) (**A**)
- [ ] 14.11 Private cloud networking and microsegmentation tools (**S**)
- [ ] 14.12 Module review

Status: Not Started

## Module 15: SRE and Resilience

- [ ] 15.1 SLI, SLO and error budgets for checkout, with burn-rate alerts. Also: SLA, toil, capacity planning, blameless postmortems (**L**)
- [ ] 15.2 Load testing with k6, and finding the bottleneck (**L**)
- [ ] 15.3 High availability and scalability: remove each single point of failure (**C**)
- [ ] 15.4 Chaos engineering: kill Pods, add latency, partition the network (**C**)
- [ ] 15.5 Disaster recovery: RPO, RTO, backup, restore, and the four AWS strategies. Also: AWS Backup, immutable backups (study) (**A**)
- [ ] 15.6 Multi-region active-active and multi-cluster design. Also: Aurora Global Database, DynamoDB global tables, multi-cluster service discovery (**S**)
- [ ] 15.7 Business continuity planning and cyber resilience: runbooks and a tabletop exercise. Also: business impact analysis, ransomware and identity recovery (**S**)
- [ ] 15.9 Distributed systems: CAP, consistency models, saga, distributed locks, bulkhead, load shedding, fallback, gRPC, schema registry, domain-driven design (**L**)
- [ ] 15.8 Module review

Status: Not Started

## Module 16: Security Operations and Zero Trust

- [ ] 16.1 Zero-trust architecture applied to our application (**S**)
- [ ] 16.2 IAM Identity Center, Organizations and SCPs (**S**, see the credit warning below)
- [ ] 16.3 GuardDuty, Security Hub, AWS Config (**A**, short trial then switched off)
- [ ] 16.4 SIEM: send Falco, CloudTrail and application events to one place, and write detections (**C**)
- [ ] 16.5 SOAR and automated incident response: isolate a compromised Pod. Also: leaked-credential response, threat intelligence (**C**)
- [ ] 16.6 API security: rate limits, broken authorization tests, behavioural bot detection. Also: OWASP API Security Top 10 (**L**)
- [ ] 16.7 AI-driven threat detection: anomaly detection on payment events (**L**)
- [ ] 16.8 Banking infrastructure security: segregation of duties, audit trails, PCI DSS concepts. Also: privileged access management (**S**)
- [ ] 16.9 Module review: detect, contain and write up one simulated attack on our own lab

Status: Not Started

## Module 17: Production Readiness

- [ ] 17.1 Security hardening review (**L**)
- [ ] 17.2 Backup and restore drill, timed against RPO and RTO (**A**)
- [ ] 17.3 Cost review and Well-Architected self-assessment (**L**)
- [ ] 17.4 Troubleshooting exam: several unknown faults (**C**)
- [ ] 17.5 Final production deployment, demonstrated and then destroyed (**A**)
- [ ] 17.6 Portfolio: final README, architecture diagram, demo recording (**L**)

Status: Not Started

---

## Codespaces quota plan

A free personal account includes 120 core-hours and 15 GB-month of storage each month.

| Use | Core-hours |
|---|---|
| 22 two-hour sessions on 2 cores | 88 |
| 8 hours of heavy labs on 4 cores | 32 |
| **Total** | **120** |

- Stop the Codespace after every session. Core-hours count while it runs.
- Keep only one Codespace. Storage counts even while it is stopped, so remove unused Docker images.
- Push your work to GitHub before stopping. An unused Codespace is eventually deleted.
- In heavy modules (08, 10, 11) the quota may run out before the month ends.

## AWS cost plan

Prices are for US Regions. Check the pricing page again before each lab.

| Resource | Per hour | Left on for 30 days | Source |
|---|---|---|---|
| EKS control plane, standard support | $0.10 | $72 | Checked 2026-12-23 |
| EKS control plane, extended support | $0.60 | $432 | Checked 2026-12-23 |
| Transit Gateway, per attachment | $0.05 | $36 | Checked 2026-12-23 |
| Site-to-Site VPN connection | $0.05 | $36 | Checked 2026-12-23 |
| Network Firewall, per endpoint | $0.395 | $284 | Secondary source |
| Public IPv4 address | $0.005 | $3.60 | Checked 2026-12-23 |
| Interface endpoint, per AZ | $0.01 | $7.20 | Secondary source |
| NAT gateway | $0.045 | $32 | From memory, verify |
| Application Load Balancer, before usage | $0.0225 | $16 | From memory, verify |

One forgotten EKS cluster uses almost the whole budget in a month. A three-hour EKS session with two small nodes and a load balancer should cost under $1.

### Account rules that can end the project early

These apply to accounts opened on or after 15 July 2025. Milestone 1.2 checks which apply to you.

1. **Free plan accounts close** after six months or when credits run out, whichever comes first.
2. **Credits expire** 12 months after the account was opened. Some older AWS pages say six, so trust the date in your Billing console.
3. **Joining an AWS Organization or setting up Control Tower can expire Free Tier credits immediately.** That is why 16.2 is study only.
4. **The Free plan excludes some services.** Network Firewall needs the Paid plan, and managed EKS may too. Upgrading keeps the credits, but usage beyond them is billed to you.

### Our deadline

The console shows **18 March 2027**, 86 days after 23 December 2026. A "days remaining" counter like this normally marks the end of the Free plan, when AWS closes the account.

- At five sessions a week, we would be around Module 08 by then. The remaining modules need AWS too.
- Upgrading to the Paid plan before that date keeps the account open and keeps unused credits until 12 months after it was opened. Usage beyond the credits is then charged to your card.
- Decide by 1 March 2027, with budget alerts already working (milestone 4.2).
- Do not keep the only copy of anything in AWS.

### Cost log

| Date | Milestone | Hours | Estimated | Actual | Cleanup verified |
|---|---|---|---|---|---|
| 2026-12-26 | 4.2 | Stays on | A few cents a month | Not in the bill yet | Kept on purpose: trail, log bucket, two budgets |
| 2026-12-26 | 4.3 | Stays on | $0 | $0 | Kept on purpose: role, boundary, Access Analyzer |
| 2026-12-27 | 4.4 | Stays on | $0 | $0 | Kept for 4.5 to 4.7: VPC, subnets, S3 endpoint. No NAT gateway |
| 2026-12-28 | 4.5 | Under 2 | Under $0.04 | Not in the bill yet | Yes: server, disk, flow log and log group are gone |
| 2026-12-29 | 4.6 | Under 2 | Under $0.04 | Not in the bill yet | Yes: server, both disks and public IP are gone |
| 2027-01-02 | 4.6, 4.7 | Under 1 | Under $0.02 | Not in the bill yet | Yes: server, both disks and public IP are gone, no snapshots |

## Topic coverage

Every topic you listed is mapped to a milestone in [docs/topic-coverage.md](docs/topic-coverage.md).
