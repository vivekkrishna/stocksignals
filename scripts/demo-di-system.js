#!/usr/bin/env node

/**
 * Demo script showing the complete Dependency Injection system
 * This demonstrates mock data source → WebSocket server → client connection
 */

const WebSocket = require('ws');
const { spawn } = require('child_process');

console.log('🚀 Stock Trading Assistant - Dependency Injection Demo');
console.log('====================================================');

// Start the server with fast mock data
console.log('📡 Starting server with fast mock data...');
const serverProcess = spawn('./scripts/start-server.sh', ['--mode', 'mock', '--interval', '2000'], {
  stdio: 'pipe',
  shell: true
});

let serverReady = false;

serverProcess.stdout.on('data', (data) => {
  const output = data.toString();
  console.log('🖥️  SERVER:', output.trim());
  
  if (output.includes('Server started successfully')) {
    serverReady = true;
    setTimeout(startClientDemo, 2000); // Give server time to fully initialize
  }
});

serverProcess.stderr.on('data', (data) => {
  console.error('❌ SERVER ERROR:', data.toString().trim());
});

function startClientDemo() {
  if (!serverReady) {
    console.log('⏳ Waiting for server to be ready...');
    return;
  }

  console.log('\n👤 Starting WebSocket client demo...');
  
  const ws = new WebSocket('ws://localhost:8080');
  let signalCount = 0;
  const maxSignals = 5;

  ws.on('open', () => {
    console.log('✅ Client connected to WebSocket server');
    
    // Subscribe to multiple stocks
    const stocks = ['AAPL', 'TSLA', 'NVDA'];
    stocks.forEach(stock => {
      console.log(`📡 Subscribing to ${stock}...`);
      ws.send(JSON.stringify({
        type: 'subscribe',
        symbol: stock
      }));
    });
  });

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'status':
          console.log('📊 STATUS:', message.data.message);
          break;
          
        case 'signal':
          signalCount++;
          const signal = message.data;
          console.log(`\n🎯 SIGNAL #${signalCount}:`);
          console.log(`   Symbol: ${signal.symbol}`);
          console.log(`   Recommendation: ${signal.recommendation}`);
          console.log(`   Confidence: ${Math.round(signal.confidence * 100)}%`);
          console.log(`   Price: $${signal.price} (${signal.changePercent > 0 ? '+' : ''}${signal.changePercent.toFixed(2)}%)`);
          console.log(`   Reasoning: ${signal.reasoning}`);
          console.log(`   Source: ${signal.source}`);
          if (signal.upcomingEvent) {
            console.log(`   Upcoming: ${signal.upcomingEvent.description} (${signal.upcomingEvent.importance})`);
          }
          
          // Stop after receiving enough signals
          if (signalCount >= maxSignals) {
            console.log(`\n✅ Demo complete! Received ${signalCount} signals.`);
            console.log('🎉 Dependency Injection system working perfectly!');
            cleanup();
          }
          break;
          
        case 'error':
          console.error('❌ ERROR:', message.data.message);
          break;
          
        default:
          console.log('📨 Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('❌ Failed to parse message:', error);
    }
  });

  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
    cleanup();
  });

  ws.on('close', () => {
    console.log('👋 WebSocket connection closed');
  });

  // Timeout safety
  setTimeout(() => {
    if (signalCount < maxSignals) {
      console.log(`⏰ Demo timeout - received ${signalCount}/${maxSignals} signals`);
      cleanup();
    }
  }, 30000); // 30 second timeout
}

function cleanup() {
  console.log('\n🧹 Cleaning up...');
  
  if (serverProcess && !serverProcess.killed) {
    console.log('🛑 Stopping server...');
    serverProcess.kill('SIGINT');
  }
  
  setTimeout(() => {
    console.log('👋 Demo finished!');
    process.exit(0);
  }, 2000);
}

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n🛑 Received SIGINT, cleaning up...');
  cleanup();
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Received SIGTERM, cleaning up...');
  cleanup();
});