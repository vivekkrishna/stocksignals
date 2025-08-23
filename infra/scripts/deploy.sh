#!/bin/bash

# Stock Trading Assistant CDK Deployment Script
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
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

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    print_error "AWS CLI is not installed. Please install it first."
    exit 1
fi

# Check if CDK is installed
if ! command -v cdk &> /dev/null; then
    print_error "AWS CDK is not installed. Installing..."
    npm install -g aws-cdk
fi

# Load environment variables if .env file exists
if [ -f .env ]; then
    print_status "Loading environment variables from .env file"
    export $(cat .env | grep -v '^#' | xargs)
fi

# Check required environment variables
if [ -z "$AWS_ACCOUNT_ID" ]; then
    print_error "AWS_ACCOUNT_ID environment variable is required"
    exit 1
fi

if [ -z "$AWS_REGION" ]; then
    print_warning "AWS_REGION not set, defaulting to us-east-1"
    export AWS_REGION=us-east-1
fi

print_status "Deploying Stock Trading Assistant Infrastructure"
print_status "Account: $AWS_ACCOUNT_ID"
print_status "Region: $AWS_REGION"
print_status "Environment: ${ENVIRONMENT:-development}"

# Install dependencies
print_status "Installing dependencies..."
npm install

# Build the project
print_status "Building CDK project..."
npm run build

# Bootstrap CDK (if needed)
print_status "Checking CDK bootstrap status..."
if ! aws cloudformation describe-stacks --stack-name CDKToolkit --region $AWS_REGION &> /dev/null; then
    print_warning "CDK not bootstrapped in this account/region. Bootstrapping..."
    cdk bootstrap aws://$AWS_ACCOUNT_ID/$AWS_REGION
    print_success "CDK bootstrap completed"
else
    print_status "CDK already bootstrapped"
fi

# Synthesize the stack
print_status "Synthesizing CDK stack..."
cdk synth

# Deploy the stack
print_status "Deploying infrastructure stack..."
if [ "$1" = "--auto-approve" ]; then
    cdk deploy --require-approval never
else
    cdk deploy
fi

print_success "Deployment completed successfully!"

# Display outputs
print_status "Stack outputs:"
aws cloudformation describe-stacks \
    --stack-name StockTradingAssistantStack \
    --region $AWS_REGION \
    --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' \
    --output table

print_success "Infrastructure deployment complete!"
print_status "Next steps:"
echo "1. Update your API keys in AWS Secrets Manager"
echo "2. Configure your application to use the deployed resources"
echo "3. Test the OpenSearch collection connectivity"