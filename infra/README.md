# Infrastructure — Terraform

Infrastructure-as-code for deploying the HighFlow **API** to AWS as an ECS
Fargate service behind an Application Load Balancer. This is the managed-cloud
counterpart to the container definitions the repository already ships:

| Path | Purpose |
| :--- | :--- |
| [`backend/Dockerfile`](../backend/Dockerfile) | The image this stack runs |
| [`docker-compose.yml`](../docker-compose.yml) | Local / single-host stack |
| [`render.yaml`](../render.yaml), [`railway.json`](../railway.json) | One-click PaaS deploys |
| `infra/` | Reproducible AWS deployment, remote state, policy-scanned |

The **frontend** dashboard is a static bundle and is out of scope here — deploy
it with `render.yaml`, Railway, or any static host.

## Layout

```
infra/
├── versions.tf            # Terraform + AWS provider version constraints
├── providers.tf           # AWS provider, default_tags
├── backend.tf             # S3 remote state (configured at init time)
├── variables.tf           # Root inputs
├── main.tf                # Calls modules/api-service
├── outputs.tf             # ALB DNS name, service name, task role ARN
├── terraform.tfvars.example
├── .checkov.yaml          # Policy scan config (used by CI)
└── modules/
    └── api-service/       # Reusable ECS Fargate + ALB module
```

## Prerequisites

- Terraform >= 1.6
- An AWS account with a VPC, two public subnets and two private subnets
- An ECR repository holding the API image (`backend/Dockerfile`)
- An ACM certificate for the API hostname
- Application secrets in SSM Parameter Store or Secrets Manager
- An S3 bucket (versioned, encrypted) and a DynamoDB lock table for state

## Usage

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # then edit

terraform init \
  -backend-config="bucket=my-tf-state" \
  -backend-config="key=highflow-api/prod.tfstate" \
  -backend-config="region=us-east-1" \
  -backend-config="dynamodb_table=my-tf-locks" \
  -backend-config="encrypt=true"

terraform plan
terraform apply
```

Point a DNS record for the API hostname at the `alb_dns_name` output (Route 53
alias using `alb_zone_id`, or a CNAME).

## Checks

CI runs these in the `iac` job of [`.github/workflows/ci.yml`](../.github/workflows/ci.yml);
run them locally the same way:

```bash
terraform -chdir=infra fmt -check -recursive
terraform -chdir=infra init -backend=false
terraform -chdir=infra validate

pip install "checkov>=3,<4"
checkov --config-file infra/.checkov.yaml
```

## Security posture

- HTTPS-only listener (TLS 1.3 policy); port 80 redirects to 443.
- Tasks run in private subnets, no public IP, reachable only from the ALB SG.
- Container runs as a non-root user with a read-only root filesystem.
- Secrets are injected from SSM/Secrets Manager by ARN — never as plaintext
  environment variables and never stored in Terraform state as values.
- CloudWatch logs are encrypted with a customer-managed, auto-rotating KMS key
  and retained for a year by default.
- A WAFv2 Web ACL is associated with the load balancer when `web_acl_arn` is set.
- ECS deployment circuit breaker rolls back a failed release automatically.

Six Checkov rules are deliberately skipped, each with an inline
`checkov:skip=<id>:<reason>` comment in
[`modules/api-service/main.tf`](modules/api-service/main.tf): the three IAM
findings on the standard account-root KMS key policy, and three on the load
balancer (opt-in access logs, and a caller-supplied rather than
module-owned WAF Web ACL). The scan otherwise passes with no failures.
