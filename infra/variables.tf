variable "region" {
  description = "AWS region to deploy into."
  type        = string
}

variable "name" {
  description = "Name prefix for all resources."
  type        = string
  default     = "highflow-api"
}

variable "vpc_id" {
  description = "Existing VPC to deploy into."
  type        = string
}

variable "public_subnet_ids" {
  description = "Public subnets for the load balancer (two or more, in different AZs)."
  type        = list(string)
}

variable "private_subnet_ids" {
  description = "Private subnets for the Fargate tasks (two or more, in different AZs)."
  type        = list(string)
}

variable "container_image" {
  description = "Image reference for the API container built from backend/Dockerfile."
  type        = string
}

variable "certificate_arn" {
  description = "ACM certificate ARN for the HTTPS listener."
  type        = string
}

variable "cors_origins" {
  description = "Comma-separated CORS allowlist passed to the API as CORS_ORIGINS."
  type        = string
}

variable "web_acl_arn" {
  description = "Optional AWS WAFv2 Web ACL ARN to associate with the load balancer. Empty leaves WAF to a fronting CDN."
  type        = string
  default     = ""
}

variable "app_secret_arns" {
  description = "JWT / API-key secret env var names mapped to their SSM or Secrets Manager ARNs."
  type        = map(string)
  default     = {}
}

variable "ghl_secret_arns" {
  description = "GoHighLevel secret env var names mapped to their SSM or Secrets Manager ARNs."
  type        = map(string)
  default     = {}
}

variable "n8n_secret_arns" {
  description = "n8n secret env var names mapped to their SSM or Secrets Manager ARNs."
  type        = map(string)
  default     = {}
}
