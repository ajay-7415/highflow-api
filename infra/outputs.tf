output "alb_dns_name" {
  description = "Public DNS name of the load balancer."
  value       = module.api.alb_dns_name
}

output "alb_zone_id" {
  description = "Load balancer hosted zone ID, for a Route 53 alias."
  value       = module.api.alb_zone_id
}

output "service_name" {
  description = "ECS service name."
  value       = module.api.service_name
}

output "task_role_arn" {
  description = "Task IAM role ARN."
  value       = module.api.task_role_arn
}
