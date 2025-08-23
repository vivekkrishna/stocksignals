#!/bin/bash

# Script to run Benzinga Kotlin integration tests
# Usage: ./scripts/run-integration-tests.sh [api-key]

set -e

echo "🧪 Benzinga Kotlin Integration Tests"
echo "===================================="

# Check if API key is provided as argument or environment variable
if [ -n "$1" ]; then
    export BENZINGA_API_KEY="$1"
    echo "🔑 Using API key from command line argument"
elif [ -n "$BENZINGA_API_KEY" ]; then
    echo "🔑 Using API key from environment variable"
else
    echo "❌ BENZINGA_API_KEY is required"
    echo ""
    echo "Usage:"
    echo "  ./scripts/run-integration-tests.sh YOUR_API_KEY"
    echo "  or"
    echo "  export BENZINGA_API_KEY=YOUR_API_KEY && ./scripts/run-integration-tests.sh"
    echo ""
    echo "💡 Get your API key from: https://www.benzinga.com/apis/"
    exit 1
fi

# Validate API key format (basic check)
if [ ${#BENZINGA_API_KEY} -lt 10 ]; then
    echo "⚠️  API key seems too short. Please verify your Benzinga API key."
fi

echo "📊 Focus stocks: AAPL, TSLA, NVDA"
echo "⏱️  Test timeout: 2 minutes per test"
echo ""

# Run unit tests first
echo "🔧 Running unit tests..."
./gradlew test --info

if [ $? -eq 0 ]; then
    echo "✅ Unit tests passed"
else
    echo "❌ Unit tests failed"
    exit 1
fi

echo ""

# Run mock integration tests
echo "🎭 Running mock integration tests..."
./gradlew test --tests "*MockApiIntegrationTest" --info

if [ $? -eq 0 ]; then
    echo "✅ Mock integration tests passed"
else
    echo "❌ Mock integration tests failed"
    exit 1
fi

echo ""

# Run real API integration tests
echo "🌐 Running real API integration tests..."
echo "⚠️  This will connect to actual Benzinga WebSocket streams"
echo "📡 Testing latency, data reception, and signal processing"
echo ""

./gradlew integrationTest --info

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 All integration tests passed!"
    echo ""
    echo "✅ WebSocket connections working"
    echo "✅ Real-time data reception validated"
    echo "✅ Signal processing pipeline verified"
    echo "✅ Latency requirements met (<5 seconds)"
    echo "✅ Focus stock filtering working"
    echo "✅ Connection health monitoring active"
    echo ""
    echo "🚀 Benzinga Kotlin client is ready for production!"
else
    echo ""
    echo "❌ Integration tests failed"
    echo ""
    echo "🔍 Common issues:"
    echo "  • Invalid API key"
    echo "  • Network connectivity problems"
    echo "  • Benzinga API rate limits"
    echo "  • Outside market hours (limited data)"
    echo ""
    echo "💡 Check logs above for specific error details"
    exit 1
fi