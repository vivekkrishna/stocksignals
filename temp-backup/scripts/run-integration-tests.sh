#!/bin/bash

# Integration Test Runner Script
# Usage: ./scripts/run-integration-tests.sh [mock|real|all]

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

# Default to running all tests
TEST_TYPE=${1:-all}

print_status "Running integration tests: $TEST_TYPE"

case $TEST_TYPE in
    "mock")
        print_status "Running mock-based integration tests..."
        npm run test:integration:mock
        print_success "Mock integration tests completed!"
        ;;
    "real")
        print_status "Running real API integration tests..."
        
        # Check if API key is set
        if [ -z "$BENZINGA_API_KEY" ]; then
            print_error "BENZINGA_API_KEY environment variable is not set!"
            print_warning "Real API tests require a valid Benzinga Pro API key."
            print_warning "Get one at: https://www.benzinga.com/apis/"
            print_warning "Then run: export BENZINGA_API_KEY=\"your-key-here\""
            exit 1
        fi
        
        print_status "API key found, running real API tests..."
        npm run test:integration:real
        print_success "Real API integration tests completed!"
        ;;
    "all")
        print_status "Running all integration tests..."
        
        # Run mock tests first
        print_status "1/2 Running mock-based integration tests..."
        npm run test:integration:mock
        print_success "Mock integration tests passed!"
        
        # Run real tests if API key is available
        if [ -z "$BENZINGA_API_KEY" ]; then
            print_warning "BENZINGA_API_KEY not set, skipping real API tests"
            print_warning "To run real API tests, set: export BENZINGA_API_KEY=\"your-key\""
        else
            print_status "2/2 Running real API integration tests..."
            npm run test:integration:real
            print_success "Real API integration tests passed!"
        fi
        
        print_success "All available integration tests completed!"
        ;;
    *)
        print_error "Invalid test type: $TEST_TYPE"
        echo "Usage: $0 [mock|real|all]"
        echo "  mock - Run mock-based integration tests"
        echo "  real - Run real API integration tests (requires BENZINGA_API_KEY)"
        echo "  all  - Run all available integration tests (default)"
        exit 1
        ;;
esac

print_success "Integration test run completed successfully!"