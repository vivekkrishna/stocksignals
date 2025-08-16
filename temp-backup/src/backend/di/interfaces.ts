import { Signal } from '../../frontend/src/types/Signal';

// Core data source interface
export interface ISignalDataSource {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  subscribe(symbol: string): Promise<void>;
  unsubscribe(symbol: string): Promise<void>;
  getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'reconnecting';
  onSignal(callback: (signal: Signal) => void): void;
  onConnectionStatusChange(callback: (status: string) => void): void;
  getCurrentPrice(symbol: string): Promise<number | null>;
  getUpcomingEvents(symbol: string): Promise<Signal['upcomingEvent'][]>;
}

// WebSocket server interface
export interface IWebSocketServer {
  start(port: number): Promise<void>;
  stop(): Promise<void>;
  broadcast(message: any): void;
  broadcastToSubscribers(symbol: string, message: any): void;
  getConnectedClients(): number;
  onClientConnect(callback: (clientId: string) => void): void;
  onClientDisconnect(callback: (clientId: string) => void): void;
  onClientSubscribe(callback: (clientId: string, symbol: string) => void): void;
  onClientUnsubscribe(callback: (clientId: string, symbol: string) => void): void;
}

// Configuration interfaces
export interface ISignalDataSourceConfig {
  mode: 'mock' | 'real' | 'hybrid';
  mockDataInterval?: number; // milliseconds between mock signals
  enableEvents?: boolean; // whether to include upcoming events
  apiKeys?: {
    benzinga?: string;
    alphaVantage?: string;
    yahoo?: string;
  };
  focusStocks?: string[]; // priority stocks for faster processing
}

export interface IWebSocketServerConfig {
  port: number;
  heartbeatInterval?: number;
  maxConnections?: number;
  enableCors?: boolean;
  corsOrigins?: string[];
}

// Factory interfaces
export interface IDataSourceFactory {
  createDataSource(config: ISignalDataSourceConfig): ISignalDataSource;
  createWebSocketServer(config: IWebSocketServerConfig): IWebSocketServer;
}

// Service interfaces
export interface ISignalService {
  start(): Promise<void>;
  stop(): Promise<void>;
  subscribeToStock(symbol: string): Promise<void>;
  unsubscribeFromStock(symbol: string): Promise<void>;
  getConnectionStatus(): string;
  getSubscribedStocks(): string[];
}