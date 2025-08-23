#!/bin/bash

# Script to allow the bedrockaccess user to assume the stocksignals role

set -e

USER_NAME="bedrockaccess"
ROLE_ARN="arn:aws:iam::440744251193:role/stocksignals"

echo "🔐 Allowing user $USER_NAME to assume role: $ROLE_ARN"

# Step 1: Add assume role policy to the user
echo "📝 Adding AssumeRole policy to user..."
aws iam put-user-policy \
  --user-name "$USER_NAME" \
  --policy-name "AssumeStockSignalsRole" \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Action": "sts:AssumeRole",
        "Resource": "'$ROLE_ARN'"
      }
    ]
  }'

echo "✅ User policy added successfully!"

# Step 2: Update the role's trust policy to allow the user to assume it
echo "📝 Updating role trust policy..."
aws iam update-assume-role-policy \
  --role-name "stocksignals" \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Principal": {
          "Service": "ec2.amazonaws.com"
        },
        "Action": "sts:AssumeRole"
      },
      {
        "Effect": "Allow",
        "Principal": {
          "AWS": "arn:aws:iam::440744251193:user/bedrockaccess"
        },
        "Action": "sts:AssumeRole"
      }
    ]
  }'

echo "✅ Role trust policy updated successfully!"
echo "🎉 User $USER_NAME can now assume role: stocksignals"

# Verify the setup
echo "🔍 Verifying setup..."
aws iam get-user-policy --user-name "$USER_NAME" --policy-name "AssumeStockSignalsRole" > /dev/null
aws iam get-role --role-name "stocksignals" > /dev/null
echo "✅ Setup verification successful!"