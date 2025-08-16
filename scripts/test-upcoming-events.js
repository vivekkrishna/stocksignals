#!/usr/bin/env node

const WebSocket = require('ws');

const WS_URL = 'ws://localhost:8080';

async function testUpcomingEvents() {
  console.log('🧪 Testing Upcoming Events Service...');
  
  const ws = new WebSocket(WS_URL);
  
  ws.on('open', () => {
    console.log('✅ Connected to WebSocket server');
    
    // Test getting upcoming events for AAPL
    console.log('📅 Requesting upcoming events for AAPL...');
    ws.send(JSON.stringify({
      type: 'get_upcoming_events',
      symbol: 'AAPL',
      requestId: 'test-1'
    }));
    
    // Test getting next event for TSLA
    setTimeout(() => {
      console.log('📅 Requesting next event for TSLA...');
      ws.send(JSON.stringify({
        type: 'get_next_event',
        symbol: 'TSLA',
        requestId: 'test-2'
      }));
    }, 1000);
    
    // Test getting events for NVDA
    setTimeout(() => {
      console.log('📅 Requesting upcoming events for NVDA...');
      ws.send(JSON.stringify({
        type: 'get_upcoming_events',
        symbol: 'NVDA',
        requestId: 'test-3'
      }));
    }, 2000);
    
    // Close connection after tests
    setTimeout(() => {
      console.log('🔚 Closing connection...');
      ws.close();
    }, 5000);
  });
  
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'upcoming_events':
          console.log(`📊 Upcoming events for ${message.data.symbol}:`);
          message.data.events.forEach((event, index) => {
            console.log(`  ${index + 1}. ${event.type}: ${event.description}`);
            console.log(`     Date: ${new Date(event.date).toLocaleString()}`);
            console.log(`     Importance: ${event.importance}`);
            if (event.details?.expectedEPS) {
              console.log(`     Expected EPS: $${event.details.expectedEPS}`);
            }
            console.log('');
          });
          break;
          
        case 'next_event':
          console.log(`🎯 Next event for ${message.data.symbol}:`);
          if (message.data.event) {
            const event = message.data.event;
            console.log(`   ${event.type}: ${event.description}`);
            console.log(`   Date: ${new Date(event.date).toLocaleString()}`);
            console.log(`   Importance: ${event.importance}`);
          } else {
            console.log('   No upcoming events found');
          }
          console.log('');
          break;
          
        case 'status':
          console.log(`ℹ️  Status: ${message.data.message}`);
          break;
          
        case 'error':
          console.error(`❌ Error: ${message.data.message}`);
          break;
          
        default:
          console.log('📨 Received message:', message);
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
testUpcomingEvents().catch(console.error);