#!/usr/bin/env node

/**
 * Test script to verify Alpha Vantage API key is working
 * Run with: node scripts/test-alpha-vantage-api.js
 */

require('dotenv').config();

const https = require('https');

const API_KEY = process.env.ALPHA_VANTAGE_API_KEY;

if (!API_KEY) {
  console.error('❌ ALPHA_VANTAGE_API_KEY not found in environment variables');
  console.log('💡 Add your API key to .env file:');
  console.log('   ALPHA_VANTAGE_API_KEY=your_key_here');
  process.exit(1);
}

console.log('🔑 Testing Alpha Vantage API key...');
console.log(`📊 Key length: ${API_KEY.length} characters`);
console.log(`🔍 Key preview: ${API_KEY.substring(0, 4)}...${API_KEY.substring(API_KEY.length - 4)}`);

// Test API call to Alpha Vantage - Get real-time quote for AAPL
const testUrl = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=AAPL&apikey=${API_KEY}`;

https.get(testUrl, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      
      if (res.statusCode === 200 && response['Global Quote']) {
        const quote = response['Global Quote'];
        console.log('✅ Alpha Vantage API key is working!');
        console.log(`📈 AAPL Quote Retrieved:`);
        console.log(`   Symbol: ${quote['01. symbol']}`);
        console.log(`   Price: $${quote['05. price']}`);
        console.log(`   Change: ${quote['09. change']} (${quote['10. change percent']})`);
        console.log(`   Last Updated: ${quote['07. latest trading day']}`);
      } else if (response['Error Message']) {
        console.error('❌ API Error:', response['Error Message']);
      } else if (response['Note']) {
        console.error('❌ Rate limit exceeded:', response['Note']);
        console.log('💡 Alpha Vantage free tier has rate limits. Try again in a minute.');
      } else {
        console.error('❌ Unexpected response format');
        console.error('Response:', JSON.stringify(response, null, 2));
      }
    } catch (error) {
      console.error('❌ Failed to parse API response:', error.message);
      console.error('Raw response:', data);
    }
  });
}).on('error', (error) => {
  console.error('❌ Network error:', error.message);
});