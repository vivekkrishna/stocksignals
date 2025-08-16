import { ISignalDataSource, ISignalDataSourceConfig } from '../../backend/di/interfaces';
import { Signal } from '../../frontend/src/types/Signal';

export class MockSignalDataSource implements ISignalDataSource {
  private connectionStatus: 'connected' | 'connecting' | 'disconnected' | 'reconnecting' = 'disconnected';
  private subscribedSymbols: Set<string> = new Set();
  private signalCallback?: (signal: Signal) => void;
  private statusCallback?: (status: string) => void;
  private intervalId?: NodeJS.Timeout;
  private config: ISignalDataSourceConfig;

  constructor(config: ISignalDataSourceConfig) {
    this.config = config;
  }

  async connect(): Promise<void> {
    this.connectionStatus = 'connecting';
    this.statusCallback?.('connecting');
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    this.connectionStatus = 'connected';
    this.statusCallback?.('connected');
    
    // Start generating mock signals
    this.startMockSignalGeneration();
  }

  async disconnect(): Promise<void> {
    this.connectionStatus = 'disconnected';
    this.statusCallback?.('disconnected');
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }

  async subscribe(symbol: string): Promise<void> {
    this.subscribedSymbols.add(symbol);
    console.log(`📊 MockDataSource: Subscribed to ${symbol}`);
  }

  async unsubscribe(symbol: string): Promise<void> {
    this.subscribedSymbols.delete(symbol);
    console.log(`📊 MockDataSource: Unsubscribed from ${symbol}`);
  }

  getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'reconnecting' {
    return this.connectionStatus;
  }

  onSignal(callback: (signal: Signal) => void): void {
    this.signalCallback = callback;
  }

  onConnectionStatusChange(callback: (status: string) => void): void {
    this.statusCallback = callback;
  }

  async getCurrentPrice(symbol: string): Promise<number | null> {
    const basePrices: Record<string, number> = {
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

  async getUpcomingEvents(symbol: string): Promise<Signal['upcomingEvent'][]> {
    const mockEvents: Record<string, Signal['upcomingEvent'][]> = {
      'BBAI': [{
        type: 'EARNINGS',
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        description: 'Q4 2024 Earnings Call',
        importance: 'HIGH'
      }],
      'UNH': [{
        type: 'GUIDANCE',
        date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        description: '2025 Financial Guidance Update',
        importance: 'MEDIUM'
      }],
      'AAPL': [{
        type: 'CONFERENCE',
        date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
        description: 'Apple Developer Conference',
        importance: 'LOW'
      }]
    };
    
    return mockEvents[symbol] || [];
  }

  private startMockSignalGeneration(): void {
    const interval = this.config.mockDataInterval || 4000;
    
    this.intervalId = setInterval(() => {
      if (this.subscribedSymbols.size > 0 && this.signalCallback) {
        const symbols = Array.from(this.subscribedSymbols);
        const randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
        
        const signal = this.generateMockSignal(randomSymbol);
        this.signalCallback(signal);
      }
    }, interval);
  }

  private generateMockSignal(symbol: string): Signal {
    const recommendations: Signal['recommendation'][] = ['BUY', 'SELL', 'HOLD'];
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
    const types: Signal['type'][] = ['INSTANT', 'COMPREHENSIVE'];
    
    // Generate realistic price data
    const basePrices: Record<string, number> = {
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
    
    // Generate upcoming event (90% chance)
    let upcomingEvent: Signal['upcomingEvent'] = undefined;
    if (this.config.enableEvents && Math.random() < 0.9) {
      const eventTypes: Signal['upcomingEvent']['type'][] = ['EARNINGS', 'GUIDANCE', 'DIVIDEND', 'SPLIT', 'FDA_APPROVAL', 'CONFERENCE'];
      const importanceLevels: Signal['upcomingEvent']['importance'][] = ['HIGH', 'MEDIUM', 'LOW'];
      
      const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
      const importance = importanceLevels[Math.floor(Math.random() * importanceLevels.length)];
      
      const daysAhead = Math.floor(Math.random() * 30) + 1;
      const eventDate = new Date();
      eventDate.setDate(eventDate.getDate() + daysAhead);
      
      if (eventType === 'EARNINGS') {
        eventDate.setHours(16, 30, 0, 0);
      } else if (eventType === 'CONFERENCE') {
        eventDate.setHours(9, 0, 0, 0);
      } else {
        eventDate.setHours(8, 0, 0, 0);
      }
      
      const descriptions: Record<string, string> = {
        'EARNINGS': `Q${Math.floor(Math.random() * 4) + 1} ${eventDate.getFullYear()} Earnings Call`,
        'GUIDANCE': 'Updated Financial Guidance',
        'DIVIDEND': 'Ex-Dividend Date',
        'SPLIT': '2:1 Stock Split',
        'FDA_APPROVAL': 'FDA Decision Expected',
        'CONFERENCE': 'Investor Conference Presentation'
      };
      
      upcomingEvent = {
        type: eventType,
        date: eventDate.toISOString(),
        description: descriptions[eventType],
        importance: importance
      };
    }
    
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
      changePercent: Math.round(changePercent * 100) / 100,
      upcomingEvent: upcomingEvent
    };
  }
}