provider "aws" {
  region = var.region

  default_tags {
    tags = {
      project = "highflow-api"
      iac     = "terraform"
    }
  }
}
