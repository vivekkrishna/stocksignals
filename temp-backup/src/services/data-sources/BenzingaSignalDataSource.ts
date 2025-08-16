import { ISignalDataSource, ISignalDataSourceConfig } from '../../interfaces/ISignalDataSource';
import { Signal } from '../../frontend/src/types/Signal';

export class BenzingaSignalDataSource implements ISignalDataSource {
  private connectionStatus: 'connected' | 'connecting' | 'disconnected' | 'reconnecting' = 'disconnected';
  private subscribedSymbols: Set<string> = new Set();
  private signalCallback?: (signal: Signal) => void;
  private statusCallback?: (status: string) => void;
  private ws?: WebSocket;
  private config: ISignalDataSourceConfig;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;

  constructor(config: ISignalDataSourceConfig) {
    this.config = config;
  }

  async connect(): Promise<void> {
    if (this.connectionStatus === 'connected' || this.connectionStatus === 'connecting') {
      return;
    }

    this.connectionStatus = 'connecting';
    this.statusCallback?.('connecting');

    try {
      // In a real implementation, this would connect to Benzinga's WebSocket API
      // For now, we'll use a placeholder URL
      const wsUrl = this.config.wsUrl || 'wss://api.benzinga.com/v1/signals';
      
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('🔗 Connected to Benzinga WebSocket');
        this.connectionStatus = 'connected';
        this.statusCallback?.('connected');
        this.reconnectAttempts = 0;
        
        // Resubscribe to all symbols
        this.subscribedSymbols.forEach(symbol => {
          this.sendSubscription(symbol);
        });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'signal' && this.signalCallback) {
            const signal = this.transformBenzingaSignal(data);
            this.signalCallback(signal);
          }
        } catch (error) {
          console.error('Error parsing Benzinga message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('🔗 Benzinga WebSocket disconnected');
        this.connectionStatus = 'disconnected';
        this.statusCallback?.('disconnected');
        
        // Attempt reconnection
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.connectionStatus = 'reconnecting';
          this.statusCallback?.('reconnecting');
          this.reconnectAttempts++;
          
          setTimeout(() => {
            this.connect();
          }, 3000 * Math.pow(1.5, this.reconnectAttempts - 1));
        }
      };

      this.ws.onerror = (error) => {
        console.error('🔗 Benzinga WebSocket error:', error);
        this.connectionStatus = 'disconnected';
        this.statusCallback?.('disconnected');
      };

    } catch (error) {
      console.error('Failed to connect to Benzinga:', error);
      this.connectionStatus = 'disconnected';
      this.statusCallback?.('disconnected');
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.ws) {
      this.ws.close();
      this.ws = undefined;
    }
    this.connectionStatus = 'disconnected';
    this.statusCallback?.('disconnected');
  }

  async subscribe(symbol: string): Promise<void> {
    this.subscribedSymbols.add(symbol);
    
    if (this.connectionStatus === 'connected') {
      this.sendSubscription(symbol);
    }
  }

  async unsubscribe(symbol: string): Promise<void> {
    this.subscribedSymbols.delete(symbol);
    
    if (this.connectionStatus === 'connected' && this.ws) {
      this.ws.send(JSON.stringify({
        type: 'unsubscribe',
        symbol: symbol,
        apiKey: this.config.apiKey
      }));
    }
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
    try {
      // In a real implementation, this would call Benzinga's REST API
      const response = await fetch(`https://api.benzinga.com/api/v1/quote?symbols=${symbol}&token=${this.config.apiKey}`);
      const data = await response.json();
      
      if (data && data.length > 0) {
        return parseFloat(data[0].last);
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching current price from Benzinga:', error);
      return null;
    }
  }

  async getUpcomingEvents(symbol: string): Promise<Signal['upcomingEvent'][]> {
    try {
      // In a real implementation, this would call Benzinga's Calendar API
      const response = await fetch(`https://api.benzinga.com/api/v2/calendar/earnings?symbols=${symbol}&token=${this.config.apiKey}`);
      const data = await response.json();
      
      return data.map((event: any) => ({
        type: 'EARNINGS' as const,
        date: event.date,
        description: `${event.period} Earnings Call`,
        importance: event.importance || 'MEDIUM' as const
      }));
    } catch (error) {
      console.error('Error fetching upcoming events from Benzinga:', error);
      return [];
    }
  }

  private sendSubscription(symbol: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'subscribe',
        symbol: symbol,
        apiKey: this.config.apiKey,
        channels: ['signals', 'news', 'earnings']
      }));
    }
  }

  private transformBenzingaSignal(data: any): Signal {
    // Transform Benzinga's data format to our Signal interface
    return {
      symbol: data.symbol,
      recommendation: this.mapBenzingaRecommendation(data.recommendation),
      confidence: data.confidence || 0.8,
      reasoning: data.reasoning || data.summary,
      timestamp: data.timestamp || new Date().toISOString(),
      type: data.type === 'instant' ? 'INSTANT' : 'COMPREHENSIVE',
      source: 'Benzinga',
      price: data.price,
      change: data.change,
      changePercent: data.changePercent,
      upcomingEvent: data.upcomingEvent
    };
  }

  private mapBenzingaRecommendation(benzingaRec: string): Signal['recommendation'] {
    const mapping: Record<string, Signal['recommendation']> = {
      'buy': 'BUY',
      'strong_buy': 'BUY',
      'sell': 'SELL',
      'strong_sell': 'SELL',
      'hold': 'HOLD',
      'neutral': 'HOLD'
    };
    
    return mapping[benzingaRec?.toLowerCase()] || 'HOLD';
  }
}