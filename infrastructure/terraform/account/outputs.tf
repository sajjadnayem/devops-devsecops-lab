output "trail_bucket" {
  value = aws_s3_bucket.trail.id
}

output "trail_reader_arn" {
  value = aws_iam_role.trail_reader.arn
}