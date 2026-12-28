data "aws_vpc" "main" {
  tags = { Name = "devops-lab-vpc" }
}

data "aws_subnet" "public_a" {
  vpc_id = data.aws_vpc.main.id
  tags   = { Name = "devops-lab-public-a" }
}

data "aws_ami" "al2023" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }
}

resource "aws_security_group" "web" {
  name        = "devops-lab-web"
  description = "Web server for the firewall lab"
  vpc_id      = data.aws_vpc.main.id
}

resource "aws_vpc_security_group_ingress_rule" "web" {
  count = var.scenario == "sg-blocked" ? 0 : 1

  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "${var.my_ip}/32"
  ip_protocol       = "tcp"
  from_port         = 8080
  to_port           = 8080
}

resource "aws_network_acl" "public_a" {
  vpc_id     = data.aws_vpc.main.id
  subnet_ids = [data.aws_subnet.public_a.id]
  tags       = { Name = "devops-lab-public-a" }
}

resource "aws_network_acl_rule" "request_in" {
  network_acl_id = aws_network_acl.public_a.id
  egress         = false
  rule_number    = 100
  rule_action    = "allow"
  protocol       = "tcp"
  cidr_block     = "${var.my_ip}/32"
  from_port      = 8080
  to_port        = 8080
}

resource "aws_network_acl_rule" "reply_out" {
  count = var.scenario == "nacl-blocked" ? 0 : 1

  network_acl_id = aws_network_acl.public_a.id
  egress         = true
  rule_number    = 100
  rule_action    = "allow"
  protocol       = "tcp"
  cidr_block     = "${var.my_ip}/32"
  from_port      = 1024
  to_port        = 65535
}

resource "aws_instance" "web" {
  ami                         = data.aws_ami.al2023.id
  instance_type               = "t3.micro"
  subnet_id                   = data.aws_subnet.public_a.id
  vpc_security_group_ids      = [aws_security_group.web.id]
  associate_public_ip_address = true

  metadata_options {
    http_tokens = "required"
  }

  credit_specification {
    cpu_credits = "standard"
  }

  root_block_device {
    encrypted = true
  }

  user_data = <<-EOT
    #!/bin/bash
    mkdir -p /srv/web
    echo "hello from public-a" > /srv/web/index.html
    systemd-run --unit=web -p DynamicUser=yes \
      /usr/bin/python3 -m http.server 8080 --directory /srv/web
  EOT

  tags = { Name = "devops-lab-web" }
}

output "url" {
  value = "http://${aws_instance.web.public_ip}:8080"
}