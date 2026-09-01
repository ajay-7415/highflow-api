variable "name" {
  description = "Name prefix applied to every resource this module creates."
  type        = string
}

variable "vpc_id" {
  description = "VPC the service and load balancer are deployed into."
  type        = string
}

variable "public_subnet_ids" {
  description = "Public subnets for the internet-facing load balancer (two or more, in different AZs)."
  type        = list(string)

  validation {
    condition     = length(var.public_subnet_ids) >= 2
    error_message = "Provide at least two public subnets in different availability zones."
  }
}

variable "private_subnet_ids" {
  description = "Private subnets for the Fargate tasks (two or more, in different AZs)."
  type        = list(string)

  validation {
    condition     = length(var.private_subnet_ids) >= 2
    error_message = "Provide at least two private subnets in different availability zones."
  }
}

variable "container_image" {
  description = "Fully qualified image reference for the API container, e.g. <acct>.dkr.ecr.<region>.amazonaws.com/highflow-api:1.1.0."
  type        = string
}

variable "container_port" {
  description = "Port the API listens on inside the container."
  type        = number
  default     = 4000
}

variable "desired_count" {
  description = "Number of Fargate tasks to run. Two or more keeps the service available during a rolling deploy."
  type        = number
  default     = 2

  validation {
    condition     = var.desired_count >= 2
    error_message = "Run at least two tasks so a rolling deployment has no downtime."
  }
}

variable "cpu" {
  description = "Fargate task CPU units (256 = 0.25 vCPU)."
  type        = number
  default     = 512
}

variable "memory" {
  description = "Fargate task memory in MiB."
  type        = number
  default     = 1024
}

variable "certificate_arn" {
  description = "ACM certificate ARN for the HTTPS listener. The listener is HTTPS-only; plain HTTP is redirected to it."
  type        = string
}

variable "environment" {
  description = "Non-secret environment variables passed to the container."
  type        = map(string)
  default     = {}
}

variable "secrets" {
  description = "Secret environment variables, mapped to the SSM Parameter Store or Secrets Manager ARNs the task is granted to read."
  type        = map(string)
  default     = {}
}

variable "alb_ingress_cidrs" {
  description = "CIDR ranges allowed to reach the load balancer. Defaults to the public internet because the API terminates GoHighLevel and n8n webhooks; put a CDN or WAF in front to narrow it."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "access_logs_bucket" {
  description = "S3 bucket name for load balancer access logs. Leave empty to disable (not recommended for production)."
  type        = string
  default     = ""
}

variable "log_retention_days" {
  description = "CloudWatch Logs retention for the service log group. Defaults to one year to satisfy common log-retention policy."
  type        = number
  default     = 365
}

variable "web_acl_arn" {
  description = "Optional AWS WAFv2 Web ACL ARN to associate with the load balancer. Leave empty to attach WAF at a fronting CDN (e.g. CloudFront) instead."
  type        = string
  default     = ""
}

variable "health_check_path" {
  description = "Path the load balancer and container health check poll."
  type        = string
  default     = "/health"
}

variable "readonly_root_filesystem" {
  description = "Run the container with a read-only root filesystem. Disable only if the app needs local scratch space."
  type        = bool
  default     = true
}

variable "enable_deletion_protection" {
  description = "Protect the load balancer from accidental deletion. Disable only for throwaway environments."
  type        = bool
  default     = true
}

variable "tags" {
  description = "Tags applied to every taggable resource."
  type        = map(string)
  default     = {}
}
