#!/bin/bash

# Script to attach Secrets Manager policy to stocksignals user using admin credentials

set -e

USER_NAME="stocksignals"
SECRET_ARN="arn:aws:secretsmanager:us-east-1:440744251193:secret:stockdataapikeys-mBXXtm"

echo "🔐 Attaching Secrets Manager policy to user: $USER_NAME"
echo "⚠️  Note: This script should be run with admin AWS credentials"

# Create inline policy for the user
aws iam put-user-policy \
  --user-name "$USER_NAME" \
  --policy-name "SecretsManagerAccess" \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Action": [
          "secretsmanager:GetSecretValue"
        ],
        "Resource": "'$SECRET_ARN'"
      }
    ]
  }'

echo "✅ Policy attached successfully!"
echo "📋 User $USER_NAME now has access to secret: stockdataapikeys"

# Verify the policy was attached
echo "🔍 Verifying policy attachment..."
aws iam get-user-policy --user-name "$USER_NAME" --policy-name "SecretsManagerAccess" > /dev/null
echo "✅ Policy verification successful!"