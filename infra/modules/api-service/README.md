# Module: `api-service`

Runs the HighFlow API container ([`backend/Dockerfile`](../../../backend/Dockerfile))
as an AWS ECS Fargate service behind an internet-facing Application Load
Balancer. It is the infrastructure equivalent of the `highflow-api` service in
[`docker-compose.yml`](../../../docker-compose.yml) and the `render.yaml` /
`railway.json` blueprints.

## What it creates

| Area | Resources |
| :--- | :--- |
| Compute | ECS cluster (Container Insights on), Fargate task definition, ECS service with deployment circuit breaker + rollback |
| Ingress | Application Load Balancer (`drop_invalid_header_fields`, deletion protection), HTTPS listener (TLS 1.3 policy), HTTP→HTTPS redirect, IP target group with `/health` checks, optional WAFv2 Web ACL association (`web_acl_arn`) |
| Network | Two security groups — ALB (HTTPS on 443 and HTTP redirects on 80 from `alb_ingress_cidrs`) and tasks (container port from the ALB SG only, egress 443) |
| Identity | Task execution role (image pull, log write, scoped secret read, log-key decrypt) and an empty task role for the application |
| Observability | CloudWatch log group encrypted with a customer-managed KMS key (rotation enabled), 365-day retention by default |

## Usage

```hcl
module "api" {
  source = "./modules/api-service"

  name               = "highflow-api"
  vpc_id             = "vpc-0123456789abcdef0"
  public_subnet_ids  = ["subnet-aaa", "subnet-bbb"]
  private_subnet_ids = ["subnet-ccc", "subnet-ddd"]
  container_image    = "123456789012.dkr.ecr.us-east-1.amazonaws.com/highflow-api:1.1.0"
  certificate_arn    = "arn:aws:acm:us-east-1:123456789012:certificate/…"

  environment = {
    NODE_ENV     = "production"
    PORT         = "4000"
    CORS_ORIGINS = "https://dashboard.example.com"
  }

  secrets = {
    JWT_SECRET         = "arn:aws:ssm:us-east-1:123456789012:parameter/highflow/jwt-secret"
    GHL_WEBHOOK_SECRET = "arn:aws:ssm:us-east-1:123456789012:parameter/highflow/ghl-webhook-secret"
  }
}
```

## Inputs

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | — | Name prefix for every resource. |
| `vpc_id` | `string` | — | VPC to deploy into. |
| `public_subnet_ids` | `list(string)` | — | Public subnets for the ALB (≥ 2 AZs). |
| `private_subnet_ids` | `list(string)` | — | Private subnets for the tasks (≥ 2 AZs). |
| `container_image` | `string` | — | Fully qualified image reference. |
| `certificate_arn` | `string` | — | ACM certificate for the HTTPS listener. |
| `container_port` | `number` | `4000` | Port the API listens on. |
| `desired_count` | `number` | `2` | Task count (≥ 2 enforced). |
| `cpu` / `memory` | `number` | `512` / `1024` | Fargate task size. |
| `environment` | `map(string)` | `{}` | Non-secret env vars. |
| `secrets` | `map(string)` | `{}` | Env var name → SSM/Secrets Manager ARN. |
| `alb_ingress_cidrs` | `list(string)` | `["0.0.0.0/0"]` | Who can reach the ALB. |
| `access_logs_bucket` | `string` | `""` | S3 bucket for ALB access logs; empty disables them. |
| `web_acl_arn` | `string` | `""` | WAFv2 Web ACL ARN to associate with the ALB; empty leaves WAF to a fronting CDN. |
| `log_retention_days` | `number` | `365` | CloudWatch Logs retention, in days. |
| `health_check_path` | `string` | `/health` | Health check path. |
| `readonly_root_filesystem` | `bool` | `true` | Read-only container root filesystem. |
| `enable_deletion_protection` | `bool` | `true` | ALB deletion protection. |
| `tags` | `map(string)` | `{}` | Extra tags for every resource. |

## Outputs

| Name | Description |
| :--- | :--- |
| `alb_dns_name` | Load balancer DNS name. |
| `alb_zone_id` | Load balancer hosted zone ID (Route 53 alias). |
| `cluster_name` | ECS cluster name. |
| `service_name` | ECS service name. |
| `task_role_arn` | Task role ARN for application-specific grants. |
| `log_group_name` | Service CloudWatch Logs group. |
