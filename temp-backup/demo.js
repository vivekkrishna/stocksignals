const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Create HTTP server for serving the frontend
const server = http.createServer((req, res) => {
  let filePath = req.url === '/' ? '/demo.html' : req.url;
  
  // Serve the demo HTML file
  if (filePath === '/demo.html') {
    const htmlPath = path.join(__dirname, 'src/frontend/demo.html');
    fs.readFile(htmlPath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end('Demo file not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(content);
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

// Create WebSocket server
const wss = new WebSocket.Server({ server });

console.log('🚀 Stock Trading Assistant Demo Starting...');

// Sample signals
const signals = [
  { symbol: 'AAPL', recommendation: 'BUY', confidence: 0.87, reasoning: 'Earnings beat expectations by 4.7%' },
  { symbol: 'TSLA', recommendation: 'SELL', confidence: 0.72, reasoning: 'Production concerns raised' },
  { symbol: 'NVDA', recommendation: 'BUY', confidence: 0.91, reasoning: 'AI chip demand surge' },
  { symbol: 'MSFT', recommendation: 'HOLD', confidence: 0.65, reasoning: 'Mixed cloud growth signals' }
];

wss.on('connection', (ws) => {
  console.log('📱 Client connected');
  
  // Send periodic signals
  const interval = setInterval(() => {
    const signal = signals[Math.floor(Math.random() * signals.length)];
    ws.send(JSON.stringify({
      type: 'signal',
      data: {
        ...signal,
        timestamp: new Date().toISOString(),
        confidence: Math.random() * 0.4 + 0.6,
        type: 'INSTANT',
        source: 'Demo'
      }
    }));
    console.log(`📊 Sent: ${signal.symbol} ${signal.recommendation}`);
  }, 3000);
  
  ws.on('close', () => {
    clearInterval(interval);
    console.log('📱 Client disconnected');
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🌐 Demo running at: http://localhost:${PORT}`);
  console.log('📡 WebSocket server ready on same port');
  console.log('🎯 Open your browser to see the live demo!');
});