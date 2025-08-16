import { IDataSourceFactory, ISignalDataSource, IWebSocketServer, ISignalDataSourceConfig, IWebSocketServerConfig } from '@stock-trading-assistant/common-utils';
export declare class DataSourceFactory implements IDataSourceFactory {
    createDataSource(config: ISignalDataSourceConfig): ISignalDataSource;
    createWebSocketServer(config: IWebSocketServerConfig): IWebSocketServer;
}
//# sourceMappingURL=DataSourceFactory.d.ts.map