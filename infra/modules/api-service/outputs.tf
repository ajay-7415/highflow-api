output "alb_dns_name" {
  description = "Public DNS name of the load balancer. Point a CNAME or Route 53 alias at it."
  value       = aws_lb.api.dns_name
}

output "alb_zone_id" {
  description = "Hosted zone ID of the load balancer, for a Route 53 alias record."
  value       = aws_lb.api.zone_id
}

output "cluster_name" {
  description = "Name of the ECS cluster."
  value       = aws_ecs_cluster.this.name
}

output "service_name" {
  description = "Name of the ECS service."
  value       = aws_ecs_service.api.name
}

output "task_role_arn" {
  description = "ARN of the task IAM role. Attach application-specific permissions to this role."
  value       = aws_iam_role.task.arn
}

output "log_group_name" {
  description = "CloudWatch Logs group the service writes to."
  value       = aws_cloudwatch_log_group.api.name
}
