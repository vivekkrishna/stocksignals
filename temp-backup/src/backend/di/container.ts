import { Container } from 'inversify';
import { TYPES } from './types';
import { 
  ISignalDataSource, 
  IWebSocketServer, 
  IDataSourceFactory, 
  ISignalService,
  ISignalDataSourceConfig,
  IWebSocketServerConfig
} from './interfaces';

// Implementations
import { MockSignalDataSource } from '../../services/data-sources/MockSignalDataSource';
import { BenzingaSignalDataSource } from '../../services/data-sources/BenzingaSignalDataSource';
import { WebSocketServerImpl } from '../websocket/WebSocketServerImpl';
import { DataSourceFactory } from '../factories/DataSourceFactory';
import { SignalService } from '../services/SignalService';

// Create and configure the DI container
export function createContainer(): Container {
  const container = new Container();

  // Bind configurations
  container.bind<ISignalDataSourceConfig>(TYPES.DataSourceConfig).toConstantValue({
    mode: (process.env.SIGNAL_DATA_MODE as 'mock' | 'real' | 'hybrid') || 'mock',
    mockDataInterval: parseInt(process.env.MOCK_DATA_INTERVAL || '4000'),
    enableEvents: process.env.ENABLE_EVENTS !== 'false',
    apiKeys: {
      benzinga: process.env.BENZINGA_API_KEY,
      alphaVantage: process.env.ALPHA_VANTAGE_API_KEY,
      yahoo: process.env.YAHOO_API_KEY,
    },
    focusStocks: process.env.FOCUS_STOCKS?.split(',') || ['AAPL', 'TSLA', 'NVDA']
  });

  container.bind<IWebSocketServerConfig>(TYPES.WebSocketServerConfig).toConstantValue({
    port: parseInt(process.env.WS_PORT || '8080'),
    heartbeatInterval: parseInt(process.env.WS_HEARTBEAT_INTERVAL || '30000'),
    maxConnections: parseInt(process.env.WS_MAX_CONNECTIONS || '100'),
    enableCors: process.env.WS_ENABLE_CORS !== 'false',
    corsOrigins: process.env.WS_CORS_ORIGINS?.split(',') || ['http://localhost:3000']
  });

  // Bind factories
  container.bind<IDataSourceFactory>(TYPES.DataSourceFactory).to(DataSourceFactory).inSingletonScope();

  // Bind services
  container.bind<ISignalService>(TYPES.SignalService).to(SignalService).inSingletonScope();

  // Bind data sources (will be created by factory)
  container.bind<ISignalDataSource>(TYPES.DataSource).toDynamicValue((context) => {
    const factory = context.container.get<IDataSourceFactory>(TYPES.DataSourceFactory);
    const config = context.container.get<ISignalDataSourceConfig>(TYPES.DataSourceConfig);
    return factory.createDataSource(config);
  }).inSingletonScope();

  // Bind WebSocket server (will be created by factory)
  container.bind<IWebSocketServer>(TYPES.WebSocketServer).toDynamicValue((context) => {
    const factory = context.container.get<IDataSourceFactory>(TYPES.DataSourceFactory);
    const config = context.container.get<IWebSocketServerConfig>(TYPES.WebSocketServerConfig);
    return factory.createWebSocketServer(config);
  }).inSingletonScope();

  return container;
}

// Export a default container instance
export const container = createContainer();