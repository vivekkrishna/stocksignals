#!/bin/bash

# Simple API test script
export BENZINGA_API_KEY="bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5"

echo "🔑 Testing Benzinga API with key: ${BENZINGA_API_KEY:0:10}..."
echo "📊 Focus stocks: AAPL, TSLA, NVDA"
echo ""

# Test the API key with a simple curl request first
echo "🌐 Testing API key with REST endpoint..."
curl -s "https://api.benzinga.com/api/v2/news?token=${BENZINGA_API_KEY}&pagesize=1&displayOutput=full" | head -200

echo ""
echo "✅ If you see JSON response above, your API key is working!"
echo ""
echo "Now run the Kotlin tests:"
echo "  export BENZINGA_API_KEY=\"bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5\""
echo "  ./gradlew build"
echo "  ./gradlew test"
echo "  ./gradlew integrationTest"