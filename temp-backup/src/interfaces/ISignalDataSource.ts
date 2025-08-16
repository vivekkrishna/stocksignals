import { Signal } from '../frontend/src/types/Signal';

export interface ISignalDataSource {
  /**
   * Connect to the data source
   */
  connect(): Promise<void>;
  
  /**
   * Disconnect from the data source
   */
  disconnect(): Promise<void>;
  
  /**
   * Subscribe to signals for a specific symbol
   */
  subscribe(symbol: string): Promise<void>;
  
  /**
   * Unsubscribe from signals for a specific symbol
   */
  unsubscribe(symbol: string): Promise<void>;
  
  /**
   * Get connection status
   */
  getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'reconnecting';
  
  /**
   * Set up signal listener
   */
  onSignal(callback: (signal: Signal) => void): void;
  
  /**
   * Set up connection status listener
   */
  onConnectionStatusChange(callback: (status: string) => void): void;
  
  /**
   * Get current price for a symbol
   */
  getCurrentPrice(symbol: string): Promise<number | null>;
  
  /**
   * Get upcoming events for a symbol
   */
  getUpcomingEvents(symbol: string): Promise<Signal['upcomingEvent'][]>;
}

export interface ISignalDataSourceConfig {
  mode: 'mock' | 'real';
  apiKey?: string;
  wsUrl?: string;
  mockDataInterval?: number;
  enableEvents?: boolean;
}