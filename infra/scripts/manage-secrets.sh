#!/bin/bash

# Stock Trading Assistant Secrets Management Script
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

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

SECRET_NAME="stock-trading-assistant/api-keys"
AWS_REGION=${AWS_REGION:-us-east-1}

# Function to update API keys from local .env file
update_api_keys() {
    print_status "Updating API keys in Secrets Manager from local .env file..."
    
    # Get current Benzinga and Alpha Vantage keys from local .env
    if [ -f "../backend/.env" ]; then
        BENZINGA_KEY=$(grep "BENZINGA_API_KEY=" ../backend/.env | cut -d'=' -f2)
        ALPHA_VANTAGE_KEY=$(grep "ALPHA_VANTAGE_API_KEY=" ../backend/.env | cut -d'=' -f2)
    else
        print_error "Backend .env file not found. Please ensure API keys are configured."
        exit 1
    fi
    
    if [ -z "$BENZINGA_KEY" ] || [ -z "$ALPHA_VANTAGE_KEY" ]; then
        print_error "API keys not found in .env file. Please configure them first."
        exit 1
    fi
    
    # Create the secret value JSON
    SECRET_VALUE=$(cat <<EOF
{
  "benzinga": "$BENZINGA_KEY",
  "alpha_vantage": "$ALPHA_VANTAGE_KEY",
  "financial_modeling_prep": "",
  "seeking_alpha": "",
  "reuters": ""
}
EOF
)
    
    # Update the secret
    aws secretsmanager update-secret \
        --secret-id "$SECRET_NAME" \
        --secret-string "$SECRET_VALUE" \
        --region "$AWS_REGION"
    
    print_success "API keys updated successfully in Secrets Manager"
    print_status "Benzinga key: ${BENZINGA_KEY:0:8}...${BENZINGA_KEY: -4}"
    print_status "Alpha Vantage key: ${ALPHA_VANTAGE_KEY:0:4}...${ALPHA_VANTAGE_KEY: -4}"
}

# Function to manually update API keys with interactive input
update_api_keys_manual() {
    print_status "Manual API key update - Enter your API keys:"
    
    echo -n "Benzinga API Key: "
    read -r BENZINGA_KEY
    
    echo -n "Alpha Vantage API Key: "
    read -r ALPHA_VANTAGE_KEY
    
    echo -n "Financial Modeling Prep API Key (optional): "
    read -r FMP_KEY
    
    echo -n "Seeking Alpha API Key (optional): "
    read -r SA_KEY
    
    echo -n "Reuters API Key (optional): "
    read -r REUTERS_KEY
    
    # Create the secret value JSON
    SECRET_VALUE=$(cat <<EOF
{
  "benzinga": "$BENZINGA_KEY",
  "alpha_vantage": "$ALPHA_VANTAGE_KEY",
  "financial_modeling_prep": "$FMP_KEY",
  "seeking_alpha": "$SA_KEY",
  "reuters": "$REUTERS_KEY"
}
EOF
)
    
    # Update the secret
    aws secretsmanager update-secret \
        --secret-id "$SECRET_NAME" \
        --secret-string "$SECRET_VALUE" \
        --region "$AWS_REGION"
    
    print_success "API keys updated successfully in Secrets Manager"
}

# Function to retrieve API keys
get_api_keys() {
    print_status "Retrieving API keys from Secrets Manager..."
    
    aws secretsmanager get-secret-value \
        --secret-id "$SECRET_NAME" \
        --region "$AWS_REGION" \
        --query 'SecretString' \
        --output text | jq '.'
}

# Function to test secret access
test_secret_access() {
    print_status "Testing secret access..."
    
    if aws secretsmanager describe-secret --secret-id "$SECRET_NAME" --region "$AWS_REGION" &> /dev/null; then
        print_success "Secret exists and is accessible"
        
        # Test retrieving the secret value
        if aws secretsmanager get-secret-value --secret-id "$SECRET_NAME" --region "$AWS_REGION" &> /dev/null; then
            print_success "Secret value can be retrieved"
        else
            print_error "Cannot retrieve secret value - check permissions"
        fi
    else
        print_error "Secret does not exist or is not accessible"
    fi
}

# Main script logic
case "$1" in
    "update")
        update_api_keys
        ;;
    "manual")
        update_api_keys_manual
        ;;
    "get")
        get_api_keys
        ;;
    "test")
        test_secret_access
        ;;
    *)
        echo "Usage: $0 {update|manual|get|test}"
        echo ""
        echo "Commands:"
        echo "  update  - Update API keys from local backend/.env file"
        echo "  manual  - Manually enter API keys interactively"
        echo "  get     - Retrieve and display API keys from Secrets Manager"
        echo "  test    - Test access to the secret"
        echo ""
        echo "Environment Variables:"
        echo "  AWS_REGION - AWS region (default: us-east-1)"
        echo ""
        echo "Manual JSON Update:"
        echo "  You can also update the secret directly in AWS Console:"
        echo "  1. Go to AWS Secrets Manager"
        echo "  2. Find 'stock-trading-assistant/api-keys'"
        echo "  3. Click 'Retrieve secret value' -> 'Edit'"
        echo "  4. Update the JSON with your API keys"
        exit 1
        ;;
esac