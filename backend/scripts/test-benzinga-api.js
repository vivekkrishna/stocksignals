#!/usr/bin/env node

/**
 * Test script to verify Benzinga API key is working
 * Run with: node scripts/test-benzinga-api.js
 */

require('dotenv').config();

const https = require('https');

const API_KEY = process.env.BENZINGA_API_KEY;

if (!API_KEY) {
  console.error('❌ BENZINGA_API_KEY not found in environment variables');
  console.log('💡 Add your API key to .env file:');
  console.log('   BENZINGA_API_KEY=your_key_here');
  process.exit(1);
}

console.log('🔑 Testing Benzinga API key...');
console.log(`📊 Key length: ${API_KEY.length} characters`);
console.log(`🔍 Key preview: ${API_KEY.substring(0, 8)}...${API_KEY.substring(API_KEY.length - 4)}`);

// Test API call to Benzinga
const testUrl = `https://api.benzinga.com/api/v2/news?token=${API_KEY}&pagesize=1&displayOutput=full`;

https.get(testUrl, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      
      if (res.statusCode === 200 && response.length > 0) {
        console.log('✅ Benzinga API key is working!');
        console.log(`📰 Retrieved ${response.length} news item(s)`);
        console.log(`📄 Sample headline: ${response[0]?.title || 'N/A'}`);
      } else if (res.statusCode === 401) {
        console.error('❌ Invalid API key - check your Benzinga API key');
      } else if (res.statusCode === 429) {
        console.error('❌ Rate limit exceeded - your API key is valid but you\'ve hit the limit');
      } else {
        console.error(`❌ API call failed with status ${res.statusCode}`);
        console.error('Response:', data);
      }
    } catch (error) {
      console.error('❌ Failed to parse API response:', error.message);
      console.error('Raw response:', data);
    }
  });
}).on('error', (error) => {
  console.error('❌ Network error:', error.message);
});