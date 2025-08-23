#!/bin/bash

# Test script for Calendar Earnings WebSocket Stream
# Usage: ./test-earnings-stream.sh

echo "🚀 Testing Calendar Earnings WebSocket Stream"
echo "=============================================="

# Check if API key is set
if [ -z "$BENZINGA_API_KEY" ]; then
    echo "❌ BENZINGA_API_KEY environment variable not set"
    echo "💡 Usage:"
    echo "   export BENZINGA_API_KEY=\"your-api-key-here\""
    echo "   ./test-earnings-stream.sh"
    exit 1
fi

echo "🔑 API Key found: ${BENZINGA_API_KEY:0:10}..."
echo "🔗 Target URL: wss://api.benzinga.com/api/v2.1/calendar/earnings/stream"
echo "📊 Focus stocks: AAPL, TSLA, NVDA"
echo ""

# Run the earnings stream demo
echo "🎯 Running Calendar Earnings Stream Demo..."
echo "⏳ This will connect to the WebSocket and listen for earnings data"
echo "💡 Note: May not receive data outside earnings season"
echo ""

./gradlew run --args="EarningsStreamDemo"