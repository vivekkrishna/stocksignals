const WebSocket = require('ws');

// Create WebSocket server
const wss = new WebSocket.Server({ port: 8080 });

console.log('🚀 WebSocket server started on ws://localhost:8080');

// Sample signal templates
const signalTemplates = [
  {
    recommendations: ['BUY', 'SELL', 'HOLD'],
    reasonings: [
      'Earnings beat expectations, strong guidance provided',
      'Technical breakout above key resistance level',
      'Positive analyst upgrade with price target increase',
      'Strong institutional buying activity detected',
      'Sector rotation favoring this stock category'
    ]
  }
];

// Track subscribed symbols per client
const clientSubscriptions = new Map();

// Generate signal for any symbol
const generateSignalForSymbol = (symbol) => {
  const recommendations = ['BUY', 'SELL', 'HOLD'];
  const reasonings = [
    `${symbol} showing strong momentum with volume surge`,
    `Technical analysis indicates ${symbol} breakout pattern`,
    `${symbol} earnings expectations revised upward`,
    `Institutional activity suggests ${symbol} accumulation`,
    `${symbol} sector showing relative strength`,
    `Options flow indicates bullish sentiment for ${symbol}`,
    `${symbol} breaking above key moving averages`,
    `Analyst coverage upgrade for ${symbol} with higher PT`
  ];
  
  const sources = ['Benzinga', 'Yahoo Finance', 'MarketWatch', 'Alpha Vantage', 'Bloomberg', 'Reuters', 'CNBC', 'Seeking Alpha'];
  const types = ['INSTANT', 'COMPREHENSIVE'];
  
  // Generate realistic price data based on symbol
  const getBasePrice = (symbol) => {
    const basePrices = {
      'AAPL': 185.50,
      'TSLA': 245.30,
      'NVDA': 875.20,
      'MSFT': 415.75,
      'GOOGL': 142.80,
      'AMZN': 155.90,
      'META': 485.60,
      'BBAI': 12.45,
      'UNH': 520.30,
      'AMD': 165.40,
      'NFLX': 485.20,
      'SPY': 485.75
    };
    return basePrices[symbol] || 100.00 + Math.random() * 200; // Default range $100-300
  };
  
  const basePrice = getBasePrice(symbol);
  const priceVariation = (Math.random() - 0.5) * 0.1; // ±5% variation
  const currentPrice = basePrice * (1 + priceVariation);
  const change = currentPrice - basePrice;
  const changePercent = (change / basePrice) * 100;
  
  return {
    symbol: symbol,
    recommendation: recommendations[Math.floor(Math.random() * recommendations.length)],
    confidence: Math.random() * 0.4 + 0.6, // 0.6 to 1.0
    reasoning: reasonings[Math.floor(Math.random() * reasonings.length)],
    timestamp: new Date().toISOString(),
    type: types[Math.floor(Math.random() * types.length)],
    source: sources[Math.floor(Math.random() * sources.length)],
    price: Math.round(currentPrice * 100) / 100, // Round to 2 decimal places
    change: Math.round(change * 100) / 100,
    changePercent: Math.round(changePercent * 100) / 100
  };
};

wss.on('connection', function connection(ws) {
  console.log('📱 Client connected');
  
  // Initialize subscription tracking for this client
  const clientId = Date.now() + Math.random();
  clientSubscriptions.set(ws, new Set());
  
  ws.on('message', function incoming(message) {
    try {
      const data = JSON.parse(message);
      console.log('📨 Received:', data);
      
      if (data.type === 'subscribe') {
        const symbol = data.symbol.toUpperCase();
        console.log(`✅ Subscribed to ${symbol}`);
        
        // Add to client's subscriptions
        clientSubscriptions.get(ws).add(symbol);
        
        // Send a welcome signal for the subscribed symbol
        setTimeout(() => {
          if (ws.readyState === WebSocket.OPEN) {
            const welcomeSignal = generateSignalForSymbol(symbol);
            ws.send(JSON.stringify({
              type: 'signal',
              data: welcomeSignal
            }));
            console.log(`🎯 Welcome signal sent for ${symbol}`);
          }
        }, 1000);
      }
      
      if (data.type === 'unsubscribe') {
        const symbol = data.symbol.toUpperCase();
        console.log(`❌ Unsubscribed from ${symbol}`);
        
        // Remove from client's subscriptions
        clientSubscriptions.get(ws).delete(symbol);
      }
    } catch (error) {
      console.error('❌ Error parsing message:', error);
    }
  });
  
  ws.on('close', function close() {
    console.log('📱 Client disconnected');
    clientSubscriptions.delete(ws);
  });
  
  // Send periodic signals for subscribed symbols
  const signalInterval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      const subscribedSymbols = clientSubscriptions.get(ws);
      
      if (subscribedSymbols && subscribedSymbols.size > 0) {
        // Pick a random subscribed symbol
        const symbolsArray = Array.from(subscribedSymbols);
        const randomSymbol = symbolsArray[Math.floor(Math.random() * symbolsArray.length)];
        
        const signal = generateSignalForSymbol(randomSymbol);
        
        ws.send(JSON.stringify({
          type: 'signal',
          data: signal
        }));
        
        console.log(`📊 Sent signal: ${signal.symbol} ${signal.recommendation} (${Math.round(signal.confidence * 100)}%)`);
      }
    }
  }, 4000); // Send a signal every 4 seconds
  
  // Clean up interval when client disconnects
  ws.on('close', () => {
    clearInterval(signalInterval);
    clientSubscriptions.delete(ws);
  });
});

console.log('💡 Demo signals will be sent every 5 seconds');
console.log('🎯 Supported symbols: AAPL, TSLA, NVDA, MSFT');
console.log('📡 Ready for frontend connections!');