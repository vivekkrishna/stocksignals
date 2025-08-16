"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockSignalDataSource = void 0;
class MockSignalDataSource {
    constructor(config) {
        this.connectionStatus = 'disconnected';
        this.subscribedSymbols = new Set();
        this.config = config;
    }
    async connect() {
        console.log('🔌 MockSignalDataSource: Connecting...');
        this.connectionStatus = 'connecting';
        this.statusCallback?.('connecting');
        // Simulate connection delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        this.connectionStatus = 'connected';
        this.statusCallback?.('connected');
        console.log('✅ MockSignalDataSource: Connected successfully');
        // Start generating mock signals
        console.log('🚀 MockSignalDataSource: Starting signal generation...');
        this.startMockSignalGeneration();
    }
    async disconnect() {
        this.connectionStatus = 'disconnected';
        this.statusCallback?.('disconnected');
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = undefined;
        }
    }
    async subscribe(symbol) {
        this.subscribedSymbols.add(symbol);
        console.log(`📊 MockDataSource: Subscribed to ${symbol}`);
    }
    async unsubscribe(symbol) {
        this.subscribedSymbols.delete(symbol);
        console.log(`📊 MockDataSource: Unsubscribed from ${symbol}`);
    }
    getConnectionStatus() {
        return this.connectionStatus;
    }
    onSignal(callback) {
        console.log('📞 MockSignalDataSource: Signal callback registered');
        this.signalCallback = callback;
    }
    onConnectionStatusChange(callback) {
        this.statusCallback = callback;
    }
    async getCurrentPrice(symbol) {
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
        const basePrice = basePrices[symbol] || 100.00;
        const variation = (Math.random() - 0.5) * 0.1; // ±5% variation
        return Math.round(basePrice * (1 + variation) * 100) / 100;
    }
    startMockSignalGeneration() {
        const interval = this.config.mockDataInterval || 4000;
        console.log(`⏰ Starting signal generation timer with ${interval}ms interval`);
        this.intervalId = setInterval(() => {
            console.log(`🔄 Signal generation tick - subscribed: ${this.subscribedSymbols.size}, callback: ${!!this.signalCallback}`);
            if (this.subscribedSymbols.size > 0 && this.signalCallback) {
                const symbols = Array.from(this.subscribedSymbols);
                const randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
                console.log(`📊 Generating signal for ${randomSymbol}`);
                const signal = this.generateMockSignal(randomSymbol);
                console.log(`📤 Calling signal callback with: ${signal.symbol} ${signal.recommendation}`);
                this.signalCallback(signal);
            }
            else {
                console.log(`⚠️ Skipping signal generation - no subscriptions or callback not set`);
            }
        }, interval);
        console.log(`✅ Signal generation timer started with ID: ${this.intervalId}`);
    }
    generateMockSignal(symbol) {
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
        // Generate realistic price data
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
        const basePrice = basePrices[symbol] || 100.00;
        const priceVariation = (Math.random() - 0.5) * 0.1; // ±5% variation
        const currentPrice = basePrice * (1 + priceVariation);
        const change = currentPrice - basePrice;
        const changePercent = (change / basePrice) * 100;
        // Upcoming events are now served via separate REST API endpoint
        // No longer included in signal data to reduce WebSocket payload
        return {
            symbol: symbol,
            recommendation: recommendations[Math.floor(Math.random() * recommendations.length)],
            confidence: Math.random() * 0.4 + 0.6, // 0.6 to 1.0
            reasoning: reasonings[Math.floor(Math.random() * reasonings.length)],
            timestamp: new Date().toISOString(),
            type: types[Math.floor(Math.random() * types.length)],
            source: sources[Math.floor(Math.random() * sources.length)],
            price: Math.round(currentPrice * 100) / 100,
            change: Math.round(change * 100) / 100,
            changePercent: Math.round(changePercent * 100) / 100
        };
    }
}
exports.MockSignalDataSource = MockSignalDataSource;
//# sourceMappingURL=MockSignalDataSource.js.map