# Deployment Guide

## Prerequisites

1. **AWS Account Setup**
   ```bash
   # Configure AWS CLI
   aws configure
   # Or use AWS SSO
   aws sso login --profile your-profile
   ```

2. **Install Dependencies**
   ```bash
   # Install CDK globally
   npm install -g aws-cdk
   
   # Install project dependencies
   cd infra
   npm install
   ```

## Step-by-Step Deployment

### 1. Configure Environment

```bash
# Copy and edit environment file
cp .env.example .env

# Edit with your details
AWS_ACCOUNT_ID=123456789012
AWS_REGION=us-east-1
ENVIRONMENT=development
```

### 2. Deploy Infrastructure

```bash
# Option 1: Automated deployment
./scripts/deploy.sh --auto-approve

# Option 2: Manual approval
./scripts/deploy.sh
```

### 3. Configure API Keys

```bash
# Upload your API keys to Secrets Manager
./scripts/manage-secrets.sh update

# Verify they were stored correctly
./scripts/manage-secrets.sh get
```

### 4. Test Deployment

```bash
# Test secret access
./scripts/manage-secrets.sh test

# Check stack outputs
aws cloudformation describe-stacks \
  --stack-name StockTradingAssistantStack \
  --query 'Stacks[0].Outputs'
```

## Configuration for Your Application

After deployment, update your backend application with these environment variables:

```bash
# Get these from CDK outputs
export AWS_REGION=us-east-1
export SECRET_ARN=$(aws cloudformation describe-stacks --stack-name StockTradingAssistantStack --query 'Stacks[0].Outputs[?OutputKey==`ApiKeysSecretArn`].OutputValue' --output text)
export OPENSEARCH_ENDPOINT=$(aws cloudformation describe-stacks --stack-name StockTradingAssistantStack --query 'Stacks[0].Outputs[?OutputKey==`OpenSearchCollectionEndpoint`].OutputValue' --output text)
export SERVICE_ROLE_ARN=$(aws cloudformation describe-stacks --stack-name StockTradingAssistantStack --query 'Stacks[0].Outputs[?OutputKey==`ServiceRoleArn`].OutputValue' --output text)
```

## Verification Steps

1. **Check OpenSearch Collection**
   ```bash
   # Test OpenSearch endpoint
   curl -X GET "$OPENSEARCH_ENDPOINT/_cluster/health"
   ```

2. **Verify Secret Access**
   ```bash
   # Test secret retrieval
   aws secretsmanager get-secret-value --secret-id stock-trading-assistant/api-keys
   ```

3. **Check CloudWatch Logs**
   ```bash
   # Verify log group exists
   aws logs describe-log-groups --log-group-name-prefix "/aws/stock-trading-assistant"
   ```

## Cleanup

To remove all resources:

```bash
# Destroy the stack
cdk destroy

# Confirm deletion
# Note: Some resources may need manual deletion if they contain data
```

## Troubleshooting

### Common Issues

1. **CDK Bootstrap Required**
   ```bash
   cdk bootstrap aws://YOUR-ACCOUNT-ID/YOUR-REGION
   ```

2. **Permission Denied**
   - Ensure your AWS credentials have sufficient permissions
   - Check IAM policies for CDK deployment

3. **OpenSearch Collection Creation Failed**
   - Check service quotas for OpenSearch Serverless
   - Verify region supports OpenSearch Serverless

4. **Secret Already Exists**
   - If redeploying, the secret might already exist
   - Use `./scripts/manage-secrets.sh update` to update existing secret

### Getting Help

1. Check CloudFormation events in AWS Console
2. Review CDK logs: `cdk synth --verbose`
3. Validate template: `cdk synth > template.yaml`
4. Check service quotas in AWS Console