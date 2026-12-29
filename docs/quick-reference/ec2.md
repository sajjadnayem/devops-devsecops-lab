# EC2

```bash
# Codespace, in infrastructure/terraform/compute
ID=$(terraform output -raw instance_id)
aws ec2 wait instance-status-ok --instance-ids $ID
aws ec2 describe-instance-status --instance-ids $ID --output table \
  --query 'InstanceStatuses[0].{System:SystemStatus.Status,Instance:InstanceStatus.Status,EBS:AttachedEbsStatus.Status}'
aws ssm start-session --target $ID                 # a shell, without SSH
terraform apply -replace=aws_instance.server       # new server, same data disk
terraform destroy                                  # also deletes the data disk
```

```bash
# On the server
sudo cloud-init status --wait                      # did user data finish?
sudo tail -30 /var/log/cloud-init-output.log       # its output

M=http://169.254.169.254/latest
T=$(curl -s -X PUT $M/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 300")
curl -s -H "X-aws-ec2-metadata-token: $T" $M/meta-data/instance-type

lsblk
sudo blkid /dev/sdf || sudo mkfs.xfs /dev/sdf      # format only an empty disk
sudo mkdir -p /data && sudo mount /dev/sdf /data
```

| Problem | Look at |
|---|---|
| User data did nothing | `cloud-init-output.log`, outbound port 443 |
| IMDS returns `401` | The token is missing or expired |
| `TargetNotConnected` | SSM Agent, the server's role, outbound port 443 |
| `UnauthorizedOperation` for an `assumed-role` | You are on the server, not in the Codespace |

More detail: [EC2](../modules/04-aws-fundamentals/ec2.md)
