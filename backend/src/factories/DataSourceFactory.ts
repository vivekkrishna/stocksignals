import { injectable } from 'inversify';
import { 
  IDataSourceFactory, 
  ISignalDataSource, 
  IWebSocketServer,
  ISignalDataSourceConfig,
  IWebSocketServerConfig
} from '@stock-trading-assistant/common-utils';
import { MockSignalDataSource } from '../services/data-sources/MockSignalDataSource';
import { BenzingaSignalDataSource } from '../services/data-sources/BenzingaSignalDataSource';
import { WebSocketServerImpl } from '../websocket/WebSocketServerImpl';

@injectable()
export class DataSourceFactory implements IDataSourceFactory {
  
  createDataSource(config: ISignalDataSourceConfig): ISignalDataSource {
    console.log(`🏭 DataSourceFactory: Creating data source in ${config.mode} mode`);
    
    switch (config.mode) {
      case 'mock':
        return new MockSignalDataSource(config);
        
      case 'real':
        // For now, use Benzinga as the primary real data source
        if (!config.apiKey) {
          console.warn('⚠️ No Benzinga API key provided, falling back to mock data');
          return new MockSignalDataSource(config);
        }
        return new BenzingaSignalDataSource(config);
        
      default:
        console.warn(`⚠️ Unknown data source mode: ${config.mode}, using mock data`);
        return new MockSignalDataSource(config);
    }
  }

  createWebSocketServer(config: IWebSocketServerConfig): IWebSocketServer {
    console.log(`🏭 DataSourceFactory: Creating WebSocket server on port ${config.port}`);
    return new WebSocketServerImpl(config);
  }
}