#!/bin/bash

# Milestone 1.1: BenzingaClient Real-Time Streaming
# Quick start script for terminal stock streaming

echo "🚀 Stock Adaptors AI - BenzingaClient Streaming"
echo "================================================"
echo "Milestone 1.1: Real-time stock data streaming in terminal"
echo ""

# Check if API key is set
if [ -z "$BENZINGA_API_KEY" ]; then
    echo "⚠️  BENZINGA_API_KEY not found"
    echo "💡 For real data, set your API key:"
    echo "   export BENZINGA_API_KEY=\"your-api-key-here\""
    echo ""
    echo "🎭 Will use mock data for demonstration"
    echo ""
fi

# Default stocks or use provided argument
STOCKS=${1:-"AAPL,TSLA,NVDA,MSFT,GOOGL"}

echo "📊 Streaming stocks: $STOCKS"
echo "🔄 Building and starting..."
echo ""

# Build and run the streaming application
./gradlew streamStocks -Pstocks="$STOCKS" --quiet

echo ""
echo "✅ Streaming completed"
echo "💡 To stream different stocks: ./start-streaming.sh \"AAPL,MSFT,GOOGL\""