resource "aws_iam_policy" "read_only_boundary" {
  name = "devops-lab-read-only-boundary"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "S3ReadAtMost"
        Effect   = "Allow"
        Action   = ["s3:Get*", "s3:List*"]
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role" "trail_reader" {
  name                 = "devops-lab-trail-reader"
  max_session_duration = 3600
  permissions_boundary = aws_iam_policy.read_only_boundary.arn

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:root" }
        Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "trail_reader" {
  name = "read-trail-logs"
  role = aws_iam_role.trail_reader.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "ListLogBucket"
        Effect   = "Allow"
        Action   = "s3:ListBucket"
        Resource = aws_s3_bucket.trail.arn
      },
      {
        Sid      = "ReadLogFiles"
        Effect   = "Allow"
        Action   = "s3:GetObject"
        Resource = "${aws_s3_bucket.trail.arn}/AWSLogs/*"
    }]
  })
}

resource "aws_accessanalyzer_analyzer" "external" {
  analyzer_name = "devops-lab-external-access"
  type          = "ACCOUNT"
}