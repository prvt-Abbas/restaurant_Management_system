variable "region" {
  type    = string
  default = "ap-southeast-1"
}

variable "instance_type" {
  type = string
  # 8 GB RAM: Jenkins + SonarQube + Minikube + MySQL on one machine.
  default = "t3.large"
}

variable "key_name" {
  type        = string
  description = "Existing EC2 key pair name in this region"
}

variable "ssh_cidr" {
  type        = string
  description = "Your public IP as /32, for example 203.0.113.10/32"
}
