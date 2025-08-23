#!/bin/bash

# Manual IAM Role Creation Script for Stock Trading Assistant
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Configuration
ROLE_NAME="StockTradingAssistantServiceRole"
POLICY_NAME="StockTradingAssistantServicePolicy"
AWS_REGION=${AWS_REGION:-us-east-1}
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

print_status "Creating IAM role for Stock Trading Assistant"
print_status "Account: $AWS_ACCOUNT_ID"
print_status "Region: $AWS_REGION"
print_status "Role Name: $ROLE_NAME"

# Create trust policy document
cat > /tmp/trust-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": [
          "ec2.amazonaws.com",
          "ecs-tasks.amazonaws.com",
          "lambda.amazonaws.com"
        ]
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

# Create permissions policy document
cat > /tmp/permissions-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "SecretsManagerAccess",
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue",
        "secretsmanager:DescribeSecret"
      ],
      "Resource": "arn:aws:secretsmanager:${AWS_REGION}:${AWS_ACCOUNT_ID}:secret:stock-trading-assistant/api-keys*"
    },
    {
      "Sid": "OpenSearchAccess",
      "Effect": "Allow",
      "Action": [
        "aoss:APIAccessAll",
        "aoss:CreateCollectionItems",
        "aoss:DeleteCollectionItems",
        "aoss:UpdateCollectionItems",
        "aoss:DescribeCollectionItems",
        "aoss:CreateIndex",
        "aoss:DeleteIndex",
        "aoss:UpdateIndex",
        "aoss:DescribeIndex",
        "aoss:ReadDocument",
        "aoss:WriteDocument"
      ],
      "Resource": [
        "arn:aws:aoss:${AWS_REGION}:${AWS_ACCOUNT_ID}:collection/stock-knowledge-*",
        "arn:aws:aoss:${AWS_REGION}:${AWS_ACCOUNT_ID}:index/stock-knowledge-*/*"
      ]
    },
    {
      "Sid": "BedrockAccess",
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:GetFoundationModel",
        "bedrock:ListFoundationModels"
      ],
      "Resource": [
        "arn:aws:bedrock:${AWS_REGION}::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0",
        "arn:aws:bedrock:${AWS_REGION}::foundation-model/anthropic.claude-3-haiku-20240307-v1:0",
        "arn:aws:bedrock:${AWS_REGION}::foundation-model/amazon.titan-embed-text-v1"
      ]
    },
    {
      "Sid": "CloudWatchLogsAccess",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents",
        "logs:DescribeLogGroups",
        "logs:DescribeLogStreams"
      ],
      "Resource": "arn:aws:logs:${AWS_REGION}:${AWS_ACCOUNT_ID}:log-group:/aws/stock-trading-assistant*"
    },
    {
      "Sid": "CloudWatchMetricsAccess",
      "Effect": "Allow",
      "Action": [
        "cloudwatch:PutMetricData",
        "cloudwatch:GetMetricStatistics",
        "cloudwatch:ListMetrics"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "cloudwatch:namespace": "StockTradingAssistant"
        }
      }
    },
    {
      "Sid": "S3Access",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::stock-trading-assistant-*",
        "arn:aws:s3:::stock-trading-assistant-*/*"
      ]
    }
  ]
}
EOF

# Create the IAM role
print_status "Creating IAM role..."
if aws iam get-role --role-name "$ROLE_NAME" &> /dev/null; then
    print_warning "Role $ROLE_NAME already exists, skipping creation"
else
    aws iam create-role \
        --role-name "$ROLE_NAME" \
        --assume-role-policy-document file:///tmp/trust-policy.json \
        --description "Service role for Stock Trading Assistant with access to required AWS services" \
        --max-session-duration 43200

    print_success "Created IAM role: $ROLE_NAME"
fi

# Attach the permissions policy
print_status "Creating and attaching permissions policy..."
if aws iam get-role-policy --role-name "$ROLE_NAME" --policy-name "$POLICY_NAME" &> /dev/null; then
    print_warning "Policy $POLICY_NAME already exists, updating..."
    aws iam put-role-policy \
        --role-name "$ROLE_NAME" \
        --policy-name "$POLICY_NAME" \
        --policy-document file:///tmp/permissions-policy.json
else
    aws iam put-role-policy \
        --role-name "$ROLE_NAME" \
        --policy-name "$POLICY_NAME" \
        --policy-document file:///tmp/permissions-policy.json
fi

print_success "Attached permissions policy: $POLICY_NAME"

# Get the role ARN
ROLE_ARN=$(aws iam get-role --role-name "$ROLE_NAME" --query 'Role.Arn' --output text)

print_success "IAM role created successfully!"
print_status "Role ARN: $ROLE_ARN"

# Clean up temporary files
rm -f /tmp/trust-policy.json /tmp/permissions-policy.json

# Create environment file with the role ARN
cat > ../backend/.env.aws << EOF
# AWS Configuration (generated by create-iam-role-manual.sh)
AWS_REGION=$AWS_REGION
AWS_ACCOUNT_ID=$AWS_ACCOUNT_ID
SERVICE_ROLE_ARN=$ROLE_ARN

# Use this role for your application
# You can assume this role or use it for EC2 instances, ECS tasks, etc.
EOF

print_success "Created ../backend/.env.aws with role configuration"
print_status "Next steps:"
echo "1. Create Secrets Manager secret: ./create-secrets-manual.sh"
echo "2. Create OpenSearch collection: ./create-opensearch-manual.sh"
echo "3. Source the AWS environment: source ../backend/.env.aws"