#!/usr/bin/env node

const WebSocket = require('ws');

const WS_URL = 'ws://localhost:8080';

async function testSignalGeneration() {
  console.log('🧪 Testing Signal Generation...');
  
  const ws = new WebSocket(WS_URL);
  
  ws.on('open', () => {
    console.log('✅ Connected to WebSocket server');
    
    // Subscribe to BBAI
    console.log('📡 Subscribing to BBAI...');
    ws.send(JSON.stringify({
      type: 'subscribe',
      symbol: 'BBAI'
    }));
    
    // Keep connection open for 30 seconds to see if signals come through
    setTimeout(() => {
      console.log('🔚 Closing connection after 30 seconds...');
      ws.close();
    }, 30000);
  });
  
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'signal':
          console.log(`🚨 SIGNAL RECEIVED for ${message.data.symbol}:`);
          console.log(`   Recommendation: ${message.data.recommendation}`);
          console.log(`   Confidence: ${Math.round(message.data.confidence * 100)}%`);
          console.log(`   Reasoning: ${message.data.reasoning}`);
          console.log(`   Source: ${message.data.source}`);
          console.log(`   Timestamp: ${new Date(message.data.timestamp).toLocaleTimeString()}`);
          console.log('');
          break;
          
        case 'status':
          console.log(`ℹ️  Status: ${message.data.message}`);
          break;
          
        case 'error':
          console.error(`❌ Error: ${message.data.message}`);
          break;
          
        default:
          console.log('📨 Received message:', message.type, message.data);
      }
    } catch (error) {
      console.error('❌ Failed to parse message:', error);
    }
  });
  
  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
  });
  
  ws.on('close', () => {
    console.log('👋 WebSocket connection closed');
    process.exit(0);
  });
}

// Run the test
testSignalGeneration().catch(console.error);