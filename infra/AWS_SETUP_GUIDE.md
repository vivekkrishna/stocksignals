# AWS Setup Guide

## Overview

This guide explains how to securely configure AWS credentials for the Stock Trading Assistant to access Secrets Manager.

## Prerequisites

- AWS account with admin access
- AWS CLI installed
- `stocksignals` IAM user created with access keys

## Setup Steps

### 1. Configure AWS Credentials (Choose One Method)

#### Option A: AWS CLI Profile (Recommended)
```bash
aws configure --profile stocksignals
# Enter your stocksignals user access key and secret key
# Set region to: us-east-1
# Set output format to: json
```

#### Option B: Environment Variables
```bash
export AWS_ACCESS_KEY_ID=your_access_key_here
export AWS_SECRET_ACCESS_KEY=your_secret_key_here
export AWS_REGION=us-east-1
```

#### Option C: IAM Role (Production)
When running on AWS (EC2, ECS, Lambda), use IAM roles instead of access keys.

### 2. Attach Secrets Manager Policy

Run the policy attachment script with admin credentials:
```bash
./infra/scripts/attach-policy-admin.sh
```

This attaches the following policy to the `stocksignals` user:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue"
      ],
      "Resource": "arn:aws:secretsmanager:us-east-1:440744251193:secret:stockdataapikeys-mBXXtm"
    }
  ]
}
```

### 3. Test the Setup

```bash
cd backend
npm run test:aws
```

You should see:
- ✅ Credentials valid
- ✅ Successfully retrieved API keys from Secrets Manager
- ✅ Available API keys: benzinga, alpha_vantage

## Security Best Practices

### ✅ Do:
- Use IAM roles in production
- Use AWS CLI profiles for local development
- Rotate access keys regularly
- Use minimal permissions (only Secrets Manager read access)

### ❌ Don't:
- Hardcode credentials in code
- Commit credentials to version control
- Use root account credentials
- Give excessive permissions

## Current Secret Structure

The `stockdataapikeys` secret contains:
```json
{
  "benzinga": "bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5",
  "alpha_vantage": "FWX8HYSTCB156NDP"
}
```

## Adding More API Keys

To add more data source API keys:
```bash
aws secretsmanager update-secret \
  --secret-id stockdataapikeys \
  --secret-string '{
    "benzinga": "your_benzinga_key",
    "alpha_vantage": "your_alpha_vantage_key",
    "financial_modeling_prep": "your_fmp_key",
    "seeking_alpha": "your_sa_key",
    "reuters": "your_reuters_key"
  }'
```

## Troubleshooting

### Access Denied Error
- Ensure the `stocksignals` user has the SecretsManagerAccess policy
- Verify your AWS credentials are configured correctly
- Check the secret ARN matches your region and account

### Missing API Keys
- The system will fall back to environment variables for missing keys
- Only keys present in the secret will be used from Secrets Manager
- Add missing keys to the secret as needed

## Architecture Benefits

✅ **Centralized Security**: All API keys stored securely in AWS
✅ **No Hardcoded Secrets**: No credentials in code or config files  
✅ **Automatic Fallback**: Falls back to environment variables if needed
✅ **Scalable**: Easy to add new API keys and data sources
✅ **Production Ready**: Works with IAM roles in AWS environments