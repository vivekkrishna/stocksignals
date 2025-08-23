#!/bin/bash

# Quick start script for tomorrow's earnings monitoring
# This will run the existing Application.kt with the updated focus stocks

echo "🚀 Tomorrow's Earnings Monitor - Quick Start"
echo "============================================"

# Check if API key is set
if [ -z "$BENZINGA_API_KEY" ]; then
    echo "❌ BENZINGA_API_KEY environment variable not set"
    echo ""
    echo "💡 To start monitoring:"
    echo "   export BENZINGA_API_KEY=\"your-api-key-here\""
    echo "   ./start-earnings-monitor.sh"
    echo ""
    echo "🔑 Get your API key from: https://www.benzinga.com/apis/"
    exit 1
fi

echo "🔑 API Key found: ${BENZINGA_API_KEY:0:10}..."
echo "📊 Focus stocks updated to tomorrow's earnings companies:"
echo "   PANW, FN, XP, BTDR, AGRO, RSKD, ANNX, LXEO, NYXH"
echo "   WALD, CYBN, CRGO, SCLX, BLNK, CBAT, LNZA, ADVM, MDCX, CING"
echo ""
echo "🔗 Connecting to: wss://api.benzinga.com/api/v2.1/calendar/earnings/stream"
echo "⚡ Using guidance-heavy signal formula"
echo ""
echo "🎯 Starting real-time earnings monitor..."
echo "💡 This will run continuously - press Ctrl+C to stop"
echo ""

# Run the main application which will connect to earnings stream
./gradlew run