import { ISignalDataSource, ISignalDataSourceConfig } from './ISignalDataSource';
import { IWebSocketServer, IWebSocketServerConfig } from './IWebSocketServer';

// Factory interfaces
export interface IDataSourceFactory {
  createDataSource(config: ISignalDataSourceConfig): ISignalDataSource;
  createWebSocketServer(config: IWebSocketServerConfig): IWebSocketServer;
}

// Service interfaces
export interface ISignalService {
  start(httpServer?: any): Promise<void>;
  stop(): Promise<void>;
  subscribeToStock(symbol: string): Promise<void>;
  unsubscribeFromStock(symbol: string): Promise<void>;
  getConnectionStatus(): string;
  getSubscribedStocks(): string[];
}