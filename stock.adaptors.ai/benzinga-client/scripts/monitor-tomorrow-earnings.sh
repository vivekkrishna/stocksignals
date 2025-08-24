#!/bin/bash

# Real-time earnings monitor for tomorrow's earnings announcements
# Companies: PANW, FN, XP, BTDR, AGRO, RSKD, ANNX, LXEO, NYXH, WALD, CYBN, CRGO, SCLX, BLNK, CBAT, LNZA, ADVM, MDCX, CING

echo "🚀 Tomorrow's Earnings Real-Time Monitor"
echo "========================================"

# Check if API key is set
if [ -z "$BENZINGA_API_KEY" ]; then
    echo "❌ BENZINGA_API_KEY environment variable not set"
    echo ""
    echo "💡 To start monitoring:"
    echo "   export BENZINGA_API_KEY=\"your-api-key-here\""
    echo "   ./monitor-tomorrow-earnings.sh"
    echo ""
    echo "🔑 Get your API key from: https://www.benzinga.com/apis/"
    exit 1
fi

echo "🔑 API Key found: ${BENZINGA_API_KEY:0:10}..."
echo "📊 Monitoring 19 companies reporting tomorrow"
echo "🔗 WebSocket: wss://api.benzinga.com/api/v2.1/calendar/earnings/stream"
echo "⚡ Signal Formula: Guidance-heavy (45% guidance, 30% EPS, 20% revenue, 5% importance)"
echo ""

# Start the monitor
echo "🎯 Starting real-time earnings monitor..."
echo "💡 This will run continuously - press Ctrl+C to stop"
echo ""

./gradlew tomorrowEarnings