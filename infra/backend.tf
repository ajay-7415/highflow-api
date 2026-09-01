# Remote state. The bucket name is supplied at init time so it never lands in
# version control:
#
#   terraform init \
#     -backend-config="bucket=my-tf-state" \
#     -backend-config="key=highflow-api/prod.tfstate" \
#     -backend-config="region=us-east-1" \
#     -backend-config="dynamodb_table=my-tf-locks" \
#     -backend-config="encrypt=true"
#
# The bucket must have versioning and default encryption enabled; the lock
# table needs a primary key named LockID. CI runs `init -backend=false`, so
# this block stays empty here.
terraform {
  backend "s3" {}
}
