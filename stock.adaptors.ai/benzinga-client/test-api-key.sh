#!/bin/bash

# Quick API key validation script
# This tests the Benzinga API key without requiring full Java/Gradle setup

API_KEY="bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5"

echo "🔑 Testing Benzinga API Key: ${API_KEY:0:8}...${API_KEY: -4}"
echo "📡 Making test request to Benzinga API..."

# Test the API key with a simple curl request
response=$(curl -s -w "HTTPSTATUS:%{http_code}" \
  "https://api.benzinga.com/api/v2/news?token=${API_KEY}&pagesize=1&displayOutput=full")

# Extract HTTP status code
http_code=$(echo $response | tr -d '\n' | sed -e 's/.*HTTPSTATUS://')
body=$(echo $response | sed -e 's/HTTPSTATUS\:.*//g')

echo "📊 HTTP Status: $http_code"

case $http_code in
  200)
    echo "✅ API key is valid and working!"
    echo "📰 Sample response:"
    echo "$body" | head -c 200
    echo "..."
    echo ""
    echo "🚀 Ready to run Kotlin integration tests!"
    echo "💡 Next steps:"
    echo "   1. Install Java 17: brew install openjdk@17"
    echo "   2. Run: export BENZINGA_API_KEY=\"$API_KEY\""
    echo "   3. Run: ./gradlew test"
    ;;
  401)
    echo "❌ Invalid API key - please check your Benzinga API key"
    echo "💡 Get a valid key from: https://www.benzinga.com/apis/"
    exit 1
    ;;
  429)
    echo "⚠️  Rate limit exceeded - API key is valid but you've hit the limit"
    echo "✅ API key works, just need to wait for rate limit reset"
    ;;
  *)
    echo "❌ Unexpected response: HTTP $http_code"
    echo "Response: $body"
    exit 1
    ;;
esac