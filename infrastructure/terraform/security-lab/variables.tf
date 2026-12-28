variable "region" {
  type    = string
  default = "us-east-1"
}

variable "my_ip" {
  description = "Public IPv4 address of the Codespace"
  type        = string

  validation {
    condition     = can(cidrhost("${var.my_ip}/32", 0))
    error_message = "Give one IPv4 address, without /32."
  }
}

variable "scenario" {
  type    = string
  default = "open"

  validation {
    condition     = contains(["open", "sg-blocked", "nacl-blocked"], var.scenario)
    error_message = "Use open, sg-blocked or nacl-blocked."
  }
}
