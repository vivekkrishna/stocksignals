import { Container } from 'inversify';
import { TYPES } from './types';
import { 
  ISignalDataSource, 
  IWebSocketServer, 
  IDataSourceFactory, 
  ISignalService,
  ISignalDataSourceConfig,
  IWebSocketServerConfig,
  SourceRegistry,
  MultiSourceStreamManager
} from '@stock-trading-assistant/common-utils';

// Implementations
import { DataSourceFactory } from '../factories/DataSourceFactory';
import { SignalService } from '../services/SignalService';
import { SourceRegistryImpl } from '../services/ingestion/SourceRegistry';
import { MultiSourceStreamManagerImpl } from '../services/ingestion/MultiSourceStreamManager';
import { ConfigurationLoader } from '../services/ingestion/ConfigurationLoader';
import { DataSourceRegistrar } from '../services/ingestion/DataSourceRegistrar';

// AWS Services
import { CredentialsProvider } from '../services/aws/CredentialsProvider';
import { SecretsService } from '../services/aws/SecretsService';
import { OpenSearchService } from '../services/aws/OpenSearchService';
import { BedrockService } from '../services/aws/BedrockService';

// Create and configure the DI container
export function createContainer(): Container {
  const container = new Container();

  // Bind configurations
  container.bind<ISignalDataSourceConfig>(TYPES.DataSourceConfig).toConstantValue({
    mode: (process.env.SIGNAL_DATA_MODE as 'mock' | 'real') || 'mock',
    mockDataInterval: parseInt(process.env.MOCK_DATA_INTERVAL || '4000'),
    enableEvents: process.env.ENABLE_EVENTS !== 'false',
    apiKey: process.env.BENZINGA_API_KEY,
    // focusStocks: process.env.FOCUS_STOCKS?.split(',') || ['AAPL', 'TSLA', 'NVDA']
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

  // Bind multi-source components
  container.bind<SourceRegistry>(TYPES.SourceRegistry).to(SourceRegistryImpl).inSingletonScope();
  container.bind<MultiSourceStreamManager>(TYPES.MultiSourceStreamManager).to(MultiSourceStreamManagerImpl).inSingletonScope();
  container.bind<ConfigurationLoader>(TYPES.ConfigurationLoader).to(ConfigurationLoader).inSingletonScope();
  container.bind<DataSourceRegistrar>(TYPES.DataSourceRegistrar).to(DataSourceRegistrar).inSingletonScope();

  // Bind AWS services
  container.bind<CredentialsProvider>(TYPES.CredentialsProvider).to(CredentialsProvider).inSingletonScope();
  container.bind<SecretsService>(TYPES.SecretsService).to(SecretsService).inSingletonScope();
  container.bind<OpenSearchService>(TYPES.OpenSearchService).to(OpenSearchService).inSingletonScope();
  container.bind<BedrockService>(TYPES.BedrockService).to(BedrockService).inSingletonScope();

  return container;
}

/**
 * Initialize the multi-source system by registering all data source implementations
 */
export async function initializeMultiSourceSystem(container: Container): Promise<void> {
  console.log('🚀 Initializing multi-source system...');
  
  const registrar = container.get<DataSourceRegistrar>(TYPES.DataSourceRegistrar);
  await registrar.registerAllSources();
  
  console.log('✅ Multi-source system initialized');
}

// Export a default container instance
export const container = createContainer();