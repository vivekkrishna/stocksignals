#!/bin/bash

# Stock Trading Assistant Server Startup Script

set -e

# Default values
MODE="mock"
PORT="8080"
INTERVAL="4000"
ENABLE_EVENTS="true"

# Parse command line arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --mode)
      MODE="$2"
      shift 2
      ;;
    --port)
      PORT="$2"
      shift 2
      ;;
    --interval)
      INTERVAL="$2"
      shift 2
      ;;
    --no-events)
      ENABLE_EVENTS="false"
      shift
      ;;
    --help)
      echo "Usage: $0 [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --mode MODE        Data source mode: mock, real, hybrid (default: mock)"
      echo "  --port PORT        WebSocket server port (default: 8080)"
      echo "  --interval MS      Mock data interval in milliseconds (default: 4000)"
      echo "  --no-events        Disable upcoming events in mock data"
      echo "  --help             Show this help message"
      echo ""
      echo "Examples:"
      echo "  $0                           # Start with mock data"
      echo "  $0 --mode real               # Start with real Benzinga data"
      echo "  $0 --mode mock --interval 2000  # Fast mock data every 2 seconds"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      echo "Use --help for usage information"
      exit 1
      ;;
  esac
done

# Set environment variables
export SIGNAL_DATA_MODE="$MODE"
export WS_PORT="$PORT"
export MOCK_DATA_INTERVAL="$INTERVAL"
export ENABLE_EVENTS="$ENABLE_EVENTS"
export NODE_ENV="${NODE_ENV:-development}"

# Set focus stocks
export FOCUS_STOCKS="AAPL,TSLA,NVDA,MSFT,GOOGL"

# Display configuration
echo "🚀 Starting Stock Trading Assistant Server"
echo "📊 Configuration:"
echo "   Mode: $MODE"
echo "   Port: $PORT"
echo "   Mock Interval: ${INTERVAL}ms"
echo "   Events: $ENABLE_EVENTS"
echo "   Focus Stocks: $FOCUS_STOCKS"
echo ""

# Check if we need API keys for real mode
if [ "$MODE" = "real" ]; then
  if [ -z "$BENZINGA_API_KEY" ]; then
    echo "⚠️  Warning: BENZINGA_API_KEY not set, will fall back to mock data"
  else
    echo "✅ Benzinga API key configured"
  fi
fi

# Start the server
echo "🔄 Starting server..."
cd "$(dirname "$0")/.."

if [ "$NODE_ENV" = "development" ]; then
  # Development mode with ts-node
  npx ts-node src/backend/server.ts
else
  # Production mode (assumes compiled JS)
  node dist/backend/server.js
fi