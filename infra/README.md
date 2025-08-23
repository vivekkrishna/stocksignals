# Stock Trading Assistant - AWS Infrastructure

This package contains the AWS CDK infrastructure code for the Stock Trading Assistant application.

## Architecture Overview

The infrastructure includes:

- **IAM Service Role** with permissions for all required AWS services
- **AWS Secrets Manager** for secure API key storage
- **OpenSearch Serverless** collection for stock knowledge bases
- **CloudWatch Logs** for application logging
- **CloudWatch Metrics** for monitoring
- **Bedrock** access for AI analysis

## Prerequisites

1. **AWS CLI** installed and configured
2. **Node.js** 18+ installed
3. **AWS CDK** installed globally: `npm install -g aws-cdk`
4. **AWS Account** with appropriate permissions
5. **Environment variables** configured

## Quick Start

### 1. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your AWS account details
AWS_ACCOUNT_ID=123456789012
AWS_REGION=us-east-1
ENVIRONMENT=development
```

### 2. Deploy Infrastructure

```bash
# Install dependencies
npm install

# Deploy with auto-approval
./scripts/deploy.sh --auto-approve

# Or deploy with manual approval
./scripts/deploy.sh
```

### 3. Configure API Keys

```bash
# Update API keys from your backend .env file
./scripts/manage-secrets.sh update

# Verify the keys were stored correctly
./scripts/manage-secrets.sh get
```

## Infrastructure Components

### IAM Service Role

The service role (`StockTradingAssistantServiceRole`) provides access to:

- **Secrets Manager**: Read API keys
- **OpenSearch**: Full access to stock knowledge collections
- **Bedrock**: Invoke AI models (Claude, Titan)
- **CloudWatch**: Logs and metrics
- **S3**: Data storage (if needed)
- **Systems Manager**: Parameter store access

### OpenSearch Serverless Collection

- **Collection Name**: `stock-knowledge-base`
- **Type**: Search-optimized
- **Security**: Encryption at rest and in transit
- **Access**: Controlled via IAM and resource policies

### Secrets Manager

- **Secret Name**: `stock-trading-assistant/api-keys`
- **Contents**: JSON with all API keys
- **Rotation**: Manual (can be automated later)

## Usage in Application

### Environment Variables

After deployment, configure your application with:

```bash
# From CDK outputs
AWS_REGION=us-east-1
OPENSEARCH_ENDPOINT=https://xyz.us-east-1.aoss.amazonaws.com
SECRET_ARN=arn:aws:secretsmanager:us-east-1:123456789012:secret:stock-trading-assistant/api-keys-AbCdEf
SERVICE_ROLE_ARN=arn:aws:iam::123456789012:role/StockTradingAssistantServiceRole
LOG_GROUP_NAME=/aws/stock-trading-assistant
```

### API Key Access

```typescript
// Example: Accessing API keys from Secrets Manager
import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const client = new SecretsManagerClient({ region: "us-east-1" });
const response = await client.send(new GetSecretValueCommand({
  SecretId: "stock-trading-assistant/api-keys"
}));

const apiKeys = JSON.parse(response.SecretString);
console.log(apiKeys.benzinga); // Your Benzinga API key
```

## Scripts

### Deployment Script (`scripts/deploy.sh`)

Handles the complete deployment process:
- Installs dependencies
- Builds the CDK project
- Bootstraps CDK (if needed)
- Deploys the infrastructure
- Shows stack outputs

### Secrets Management (`scripts/manage-secrets.sh`)

Manages API keys in Secrets Manager:
- `update`: Upload API keys from local .env file
- `get`: Retrieve and display stored API keys
- `test`: Test access to the secret

## Development

### Local Development

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Watch for changes
npm run watch

# Run tests
npm test

# Synthesize CloudFormation template
npm run synth
```

### CDK Commands

```bash
# List all stacks
cdk list

# Show differences
cdk diff

# Synthesize template
cdk synth

# Deploy stack
cdk deploy

# Destroy stack
cdk destroy
```

## Security Considerations

### Production Deployment

For production environments:

1. **Change removal policies** from `DESTROY` to `RETAIN`
2. **Enable deletion protection** on critical resources
3. **Use least privilege** IAM policies
4. **Enable CloudTrail** for audit logging
5. **Configure backup** for OpenSearch data
6. **Use KMS** customer-managed keys for encryption

### API Key Security

- API keys are stored encrypted in Secrets Manager
- Access is controlled via IAM policies
- Keys are never logged or exposed in CloudFormation
- Rotation can be automated using Lambda functions

## Monitoring

### CloudWatch Metrics

The application publishes custom metrics to the `StockTradingAssistant` namespace:

- Signal generation latency
- API call success rates
- Knowledge base ingestion rates
- Error rates by component

### CloudWatch Logs

All application logs are centralized in `/aws/stock-trading-assistant` log group with structured JSON logging.

## Cost Optimization

### OpenSearch Serverless

- Uses on-demand pricing
- Automatically scales based on usage
- No idle capacity costs
- Consider reserved capacity for predictable workloads

### Bedrock

- Pay-per-token pricing
- Monitor usage via CloudWatch
- Implement caching to reduce API calls
- Use appropriate model sizes

## Troubleshooting

### Common Issues

1. **CDK Bootstrap Required**
   ```bash
   cdk bootstrap aws://ACCOUNT-ID/REGION
   ```

2. **Insufficient Permissions**
   - Ensure your AWS credentials have CDK deployment permissions
   - Check IAM policies for required actions

3. **OpenSearch Access Denied**
   - Verify the service role is included in access policies
   - Check network policies allow your access pattern

4. **Secret Not Found**
   - Ensure the secret was created during deployment
   - Check the secret name matches exactly

### Getting Help

1. Check CloudFormation events in AWS Console
2. Review CDK synthesis output: `cdk synth`
3. Validate IAM permissions with policy simulator
4. Check CloudWatch logs for application errors

## Next Steps

After successful deployment:

1. **Test connectivity** to all services
2. **Configure monitoring** dashboards
3. **Set up alerting** for critical metrics
4. **Implement backup** strategies
5. **Plan for scaling** based on usage patterns