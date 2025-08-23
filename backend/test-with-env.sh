#!/bin/bash

# Load environment variables and run AWS integration test

set -e

echo "🔧 Loading environment variables from .env.aws-test..."
export $(cat .env.aws-test | grep -v '^#' | xargs)

echo "🧪 Running AWS integration test..."
npm run test:aws