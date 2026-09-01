module "api" {
  source = "./modules/api-service"

  name               = var.name
  vpc_id             = var.vpc_id
  public_subnet_ids  = var.public_subnet_ids
  private_subnet_ids = var.private_subnet_ids
  container_image    = var.container_image
  certificate_arn    = var.certificate_arn
  web_acl_arn        = var.web_acl_arn

  environment = {
    NODE_ENV         = "production"
    PORT             = "4000"
    API_PREFIX       = "/api/v1"
    APP_NAME         = var.name
    CORS_ORIGINS     = var.cors_origins
    GHL_API_BASE_URL = "https://services.leadconnectorhq.com"
    LOG_LEVEL        = "info"
  }

  secrets = merge(var.app_secret_arns, var.ghl_secret_arns, var.n8n_secret_arns)
}
