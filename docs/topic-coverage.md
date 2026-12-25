# Topic coverage

Where each topic from your own list is practised. Numbers refer to milestones in [PROJECT-ROADMAP.md](../PROJECT-ROADMAP.md).

## DevOps

| Topic | Milestone |
|---|---|
| Docker multi-stage builds | 3.5 |
| Distroless container images | 3.5 |
| Kubernetes NetworkPolicies | 8.12 |
| Kubernetes microservices architecture | 8.4, 8.14 |
| Service-to-service communication | 2.4, 8.4 |
| mTLS in Kubernetes | 11.12 |
| Default-deny egress policies | 8.12 |
| Feature flags | 2.10 |
| API gateway and Envoy proxy | 2.9, 8.8 |
| Circuit breaker pattern | 2.4, 11.12 |
| Zero-downtime deployment | 9.6 |
| High availability | 8.16, 15.3 |
| Disaster recovery | 15.5, 17.2 |
| Business continuity planning | 15.7 |
| Observability and distributed tracing | 10.1, 10.6 |
| Chaos engineering | 15.4 |
| SRE: SLI, SLO and error budgets | 15.1 |

## AWS

| Topic | Milestone |
|---|---|
| AWS mental model | 4.1 |
| IAM: users, roles, policies, STS, OIDC | 4.3, 7.4 |
| VPC, subnets, route tables, internet and NAT gateways | 4.4 |
| Security groups and NACLs | 4.5 |
| VPC endpoints and PrivateLink | 14.2, 14.3 |
| VPC Peering | 14.2 |
| Transit Gateway | 14.4 |
| Site-to-Site VPN | 14.6, 14.7 |
| Direct Connect | 14.8 |
| Network Firewall and GWLB | 14.9 |
| EC2: AMI, EBS, user data, IMDS, status checks | 4.6 |
| SSM Session Manager, bastion, Client VPN | 4.7 |
| Load balancers: ALB, NLB | 8.20, 13.1 |
| Auto Scaling | 13.1 |
| S3 | 4.8 |
| CloudWatch | 4.10, 10.9 |
| CloudTrail | 4.2, 16.4 |
| Route 53 | 13.9, 14.10 |
| ECR | 4.9, 7.4 |
| EKS basics | 8.19 |
| ECS and Fargate | 13.2 |
| RDS, RDS Proxy, Aurora | 13.3, 13.4, 13.5 |
| Backup and disaster recovery | 15.5, 17.2 |
| High availability and scalability | 13.1, 15.3 |
| KMS and Secrets Manager | 11.10, 13.10 |
| GuardDuty, Security Hub, AWS Config | 16.3 |
| Organizations, SCP, IAM Identity Center | 16.2 |
| Lambda | 13.8 |
| SQS and SNS | 13.7 |
| CloudFront | 13.9 |
| DynamoDB | 13.6 |
| ElastiCache | 13.6 |
| CloudFormation | 5.10 |
| boto3 automation | 13.11 |

## Kubernetes

| Topic | Milestone |
|---|---|
| Why Kubernetes, architecture | 8.1 |
| Pods and Pod lifecycle | 8.2 |
| ReplicaSets, Deployments, rolling updates, rollback | 8.3 |
| Blue-green and canary (Argo Rollouts) | 9.4 |
| Services: ClusterIP, NodePort, LoadBalancer, headless | 8.4 |
| Ingress | 8.8 |
| Namespaces, labels, selectors | 8.2 |
| ConfigMaps | 8.5 |
| Secrets and External Secrets | 8.5, 11.10 |
| Volumes, PV, PVC, StorageClass | 8.6 |
| Probes: liveness, readiness, startup | 8.7 |
| Requests, limits, QoS | 8.7 |
| Scheduling: taints, tolerations, affinity | 8.10 |
| StatefulSets | 8.6 |
| DaemonSets, Jobs, CronJobs | 8.9 |
| Autoscaling: HPA, VPA, Cluster Autoscaler | 8.15 |
| CoreDNS and DNS | 8.4 |
| Pod networking and CNI: Calico, Cilium | 8.11 |
| NetworkPolicy | 8.12 |
| RBAC and ServiceAccounts | 8.13 |
| IRSA and Pod Identity | 8.19 |
| Security: securityContext, Pod Security Admission | 8.13 |
| Helm | 8.14 |
| Cluster operations: drain, cordon, upgrades, backup, PDB, HA | 8.16 |
| CRDs and Operators | 8.17 |
| GitOps: Argo CD, Flux | 9.1, 9.2, 9.3 |
| Service mesh (Istio) | 11.12 |
| Multi-cluster | 15.6 |
| Troubleshooting Pods and nodes | 8.18 |
| Troubleshooting 5xx errors | 8.20 |

## DevSecOps

| Topic | Milestone |
|---|---|
| DevSecOps pipeline, automated security gates | 7.5, 11.13 |
| SonarQube (SAST) | 11.2 |
| Trivy: container and dependency scanning | 3.9, 11.3 |
| OWASP ZAP (DAST) | 11.5 |
| Cosign image signing | 11.6 |
| Software supply chain security | 11.6, 11.7 |
| WAF | 12.6 |
| Virtual patching | 12.6 |
| Zero-trust security architecture | 12.5, 16.1 |
| API schema validation | 2.10 |
| API rate limiting and security | 12.6, 16.6 |
| Behavioural bot detection | 12.6, 16.6 |
| Dynamic secrets, HashiCorp Vault | 11.9 |
| KMS | 11.10, 13.10 |
| eBPF runtime security, Falco, Tetragon | 11.11 |
| SIEM integration | 16.4 |
| SOAR | 16.5 |
| Kubernetes runtime security, container threat detection | 11.11 |
| Automated incident response | 16.5 |
| Microservices security | 8.12, 11.12 |

## Core concepts and interview areas

| Topic | Milestone |
|---|---|
| Cyber resilience engineering | 15.7 |
| Banking infrastructure security | 2.5, 16.8 |
| AI-driven threat detection | 16.7 |
| Linux: core system and container level | 3.1, 3.3 |
| OS diagnostics: vmstat, iostat, top, namespaces, veth pairs | 3.2, 3.3 |
| Debugging applications, infrastructure and pipelines | 3.11, 7.7, 8.18, 10.10, 17.4 |
| Coding, sorting, log parsing, text processing | 3.10 |
| Private cloud and microsegmentation | 8.12, 14.11 |
| Automation tools | 5.9, 6.5, 13.11 |
| Connection pooling, PgBouncer, RDS Proxy, scaling under load | 13.4, 15.2 |
| DNS: resolution and routing | 12.1, 14.10 |
| Prometheus, Grafana, Loki, ELK | 10.2, 10.3, 10.5, 10.7 |
| Hybrid HA: Direct Connect, IPsec failover, BGP | 14.5, 14.6, 14.8 |
| Hub-and-spoke inspection, East-West and North-South | 14.4, 14.9 |
| VPN stability and Dead Peer Detection | 14.7 |
| Choosing PrivateLink, Peering or Transit Gateway | 14.1 |
| Cross-account private hosted zones, Resolver rules, query limits | 14.10 |
| Multi-region active-active, RPO and RTO | 15.5, 15.6 |
| Cluster hardening: Pod Security Standards, RBAC, Pod Identity | 8.13, 8.19 |
| IAM Identity Center, Vault, External Secrets Operator | 11.9, 11.10, 16.2 |
| Locked or corrupted Terraform state | 5.7 |
| Ingress troubleshooting: 500, 502, 503, 504 | 8.20 |
| Progressive delivery and automated rollback | 9.4, 9.5 |

## Added after the full topic review

| Topic | Milestone |
|---|---|
| Linux networking and packet analysis | 3.12 |
| Linux administration, container runtimes, seccomp, AppArmor | 3.13 |
| Python basics and operations scripts | 3.10, 13.11 |
| Queue backlog, consumer lag and memory leaks | 3.11 |
| Git branching, releases, semantic versioning | 7.9 |
| Reusable workflows and infrastructure testing | 5.4, 7.2 |
| Platform engineering | 9.9 |
| Certificates and PKI | 11.15 |
| Distributed systems theory and gRPC | 15.9 |
| IAM permission boundaries and Access Analyzer | 4.3 |
| S3 replication, access points and Object Lock | 4.8 |
| Kubernetes quotas, topology spread, webhooks, audit logs | 8.7, 8.10, 8.13, 8.17 |
| X-Ray and Container Insights | 10.9 |
| Istio traffic management and fault injection | 11.12 |
| Cloudflare developer platform | 12.7 |
| AWS WAF and Route 53 routing policies | 13.9 |
| AWS Backup and immutable backups | 15.5 |
| SLA, toil, capacity planning, postmortems | 15.1 |
| Business impact analysis and ransomware recovery | 15.7 |
| Leaked-credential response | 16.5 |
| OWASP API Security Top 10 | 16.6 |
| Privileged access management | 16.8 |

## Topics you will study rather than build

| Topic | Why | What you do instead |
|---|---|---|
| Direct Connect | Needs a physical circuit | Design it, and simulate BGP failover with containers |
| Organizations, SCP, Identity Center | Can expire your AWS credits | Write and review the policies without applying them |
| Aurora, multi-region active-active | Too expensive for the budget | Design it, and compare RPO, RTO and cost |
| Private cloud platforms | Need several servers | Compare them, and practise microsegmentation with Cilium |
| Cross-account DNS | Needs a second AWS account | Build the private zones and Resolver rules in one account, and study the sharing step |
