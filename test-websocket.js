const WebSocket = require('ws');

console.log('🧪 Testing WebSocket connection to backend...');

const ws = new WebSocket('ws://localhost:8080');

ws.on('open', () => {
  console.log('✅ Connected to WebSocket server');
  
  // Subscribe to UNH
  ws.send(JSON.stringify({
    type: 'subscribe',
    symbol: 'UNH'
  }));
  
  console.log('📡 Subscribed to UNH signals');
  console.log('⏳ Waiting for signals... (should arrive every 4 seconds)');
});

ws.on('message', (data) => {
  try {
    const message = JSON.parse(data.toString());
    console.log('📊 Received:', message);
    
    if (message.type === 'signal') {
      const signal = message.data;
      console.log(`🎯 UNH Signal: ${signal.recommendation} (${Math.round(signal.confidence * 100)}%)`);
      console.log(`   Reasoning: ${signal.reasoning}`);
      console.log(`   Price: $${signal.price} (${signal.changePercent > 0 ? '+' : ''}${signal.changePercent?.toFixed(2)}%)`);
    }
  } catch (error) {
    console.error('❌ Error parsing message:', error);
  }
});

ws.on('error', (error) => {
  console.error('❌ WebSocket error:', error);
});

ws.on('close', () => {
  console.log('👋 WebSocket connection closed');
});

// Close after 30 seconds
setTimeout(() => {
  console.log('⏰ Test complete, closing connection');
  ws.close();
  process.exit(0);
}, 30000);