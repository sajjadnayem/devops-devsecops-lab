variable "region" {
  type    = string
  default = "us-east-1"
}

variable "alert_email" {
  description = "Receives budget alerts. Set it in terraform.tfvars, which Git ignores"
  type        = string
}

variable "monthly_limit_usd" {
  type    = number
  default = 10
}

variable "yearly_limit_usd" {
  type    = number
  default = 80
}

variable "log_retention_days" {
  type    = number
  default = 180
}

