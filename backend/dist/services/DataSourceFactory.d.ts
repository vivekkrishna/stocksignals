import { ISignalDataSource, ISignalDataSourceConfig } from '../interfaces/ISignalDataSource';
export declare class DataSourceFactory {
    /**
     * Create a data source based on configuration
     */
    static createSignalDataSource(config: ISignalDataSourceConfig): ISignalDataSource;
    /**
     * Create configuration from environment variables
     */
    static createConfigFromEnv(): ISignalDataSourceConfig;
    /**
     * Create configuration for demo mode
     */
    static createDemoConfig(): ISignalDataSourceConfig;
    /**
     * Create configuration for production mode
     */
    static createProductionConfig(apiKey: string): ISignalDataSourceConfig;
    /**
     * Create configuration for testing
     */
    static createTestConfig(): ISignalDataSourceConfig;
}
//# sourceMappingURL=DataSourceFactory.d.ts.map