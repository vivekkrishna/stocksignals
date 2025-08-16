import { injectable, inject } from 'inversify';
import { 
  SourceRegistry, 
  DataSourceName, 
  ISignalDataSource,
  ISignalDataSourceConfig,
  ApiKeysConfig
} from '@stock-trading-assistant/common-utils';
import { TYPES } from '../../di/types';
import { BenzingaSignalDataSource } from '../data-sources/BenzingaSignalDataSource';
import { MockSignalDataSource } from '../data-sources/MockSignalDataSource';
import { ConfigurationLoader } from './ConfigurationLoader';

/**
 * DataSourceRegistrar is responsible for mapping DataSourceName enum values
 * to their actual implementation classes in the dependency injection system.
 */
@injectable()
export class DataSourceRegistrar {
  private apiKeysConfig: ApiKeysConfig | null = null;
  
  constructor(
    @inject(TYPES.SourceRegistry) private sourceRegistry: SourceRegistry,
    @inject(TYPES.DataSourceConfig) private config: ISignalDataSourceConfig,
    @inject(TYPES.ConfigurationLoader) private configLoader: ConfigurationLoader
  ) {}

  /**
   * Register all available data source implementations
   */
  async registerAllSources(): Promise<void> {
    console.log('🔧 Registering data source implementations...');

    // Load API keys configuration
    await this.loadApiKeysConfiguration();

    // Register Benzinga data source
    this.sourceRegistry.registerSource(
      DataSourceName.BENZINGA,
      () => this.createBenzingaDataSource()
    );

    // Register Alpha Vantage data source (placeholder for now)
    this.sourceRegistry.registerSource(
      DataSourceName.ALPHA_VANTAGE,
      () => this.createAlphaVantageDataSource()
    );

    // Register Financial Modeling Prep data source (placeholder for now)
    this.sourceRegistry.registerSource(
      DataSourceName.FINANCIAL_MODELING_PREP,
      () => this.createFinancialModelingPrepDataSource()
    );

    // Register Seeking Alpha data source (placeholder for now)
    this.sourceRegistry.registerSource(
      DataSourceName.SEEKING_ALPHA,
      () => this.createSeekingAlphaDataSource()
    );

    // Register Reuters data source (placeholder for now)
    this.sourceRegistry.registerSource(
      DataSourceName.REUTERS,
      () => this.createReutersDataSource()
    );

    const stats = this.sourceRegistry.getStats();
    console.log(`✅ Registered ${stats.totalSources} data source implementations`);
    console.log(`📊 Available sources: ${stats.sourceNames.join(', ')}`);
  }

  /**
   * Load API keys configuration
   */
  private async loadApiKeysConfiguration(): Promise<void> {
    try {
      const configPath = process.env.API_KEYS_CONFIG_PATH || 'config/api-keys.yaml';
      this.apiKeysConfig = await this.configLoader.loadApiKeysFromFile(configPath);
    } catch (error) {
      console.warn('⚠️ Failed to load API keys from file, using environment variables:', error);
      this.apiKeysConfig = await this.configLoader.loadDefaultApiKeys();
    }
  }

  /**
   * Create Benzinga data source instance
   */
  private createBenzingaDataSource(): ISignalDataSource {
    const apiKey = this.getApiKeyForSource(DataSourceName.BENZINGA);
    const envConfig = this.getEnvironmentConfig();
    
    if (envConfig.mode === 'real' && apiKey) {
      return new BenzingaSignalDataSource({
        ...this.config,
        apiKey,
        mode: 'real'
      });
    } else {
      if (envConfig.mode === 'real' && !apiKey) {
        console.warn('⚠️ Benzinga API key not provided, using mock data source');
      }
      return new MockSignalDataSource({
        ...this.config,
        mode: 'mock'
      });
    }
  }

  /**
   * Create Alpha Vantage data source instance
   * TODO: Implement actual Alpha Vantage data source
   */
  private createAlphaVantageDataSource(): ISignalDataSource {
    const apiKey = this.getApiKeyForSource(DataSourceName.ALPHA_VANTAGE);
    const envConfig = this.getEnvironmentConfig();
    
    if (envConfig.mode === 'real' && apiKey) {
      console.warn('⚠️ Alpha Vantage data source not implemented yet, using mock data source');
      // TODO: return new AlphaVantageSignalDataSource({ ...this.config, apiKey, mode: 'real' });
    } else {
      if (envConfig.mode === 'real' && !apiKey) {
        console.warn('⚠️ Alpha Vantage API key not provided, using mock data source');
      }
    }
    
    return new MockSignalDataSource({
      ...this.config,
      mode: 'mock'
    });
  }

  /**
   * Create Financial Modeling Prep data source instance
   * TODO: Implement actual Financial Modeling Prep data source
   */
  private createFinancialModelingPrepDataSource(): ISignalDataSource {
    console.warn('⚠️ Financial Modeling Prep data source not implemented yet, using mock data source');
    return new MockSignalDataSource({
      ...this.config,
      mode: 'mock'
    });
  }

  /**
   * Create Seeking Alpha data source instance
   * TODO: Implement actual Seeking Alpha data source
   */
  private createSeekingAlphaDataSource(): ISignalDataSource {
    console.warn('⚠️ Seeking Alpha data source not implemented yet, using mock data source');
    return new MockSignalDataSource({
      ...this.config,
      mode: 'mock'
    });
  }

  /**
   * Create Reuters data source instance
   * TODO: Implement actual Reuters data source
   */
  private createReutersDataSource(): ISignalDataSource {
    console.warn('⚠️ Reuters data source not implemented yet, using mock data source');
    return new MockSignalDataSource({
      ...this.config,
      mode: 'mock'
    });
  }

  /**
   * Get implementation status for all data sources
   */
  getImplementationStatus(): Record<DataSourceName, 'implemented' | 'placeholder'> {
    return {
      [DataSourceName.BENZINGA]: 'implemented',
      [DataSourceName.ALPHA_VANTAGE]: 'placeholder',
      [DataSourceName.FINANCIAL_MODELING_PREP]: 'placeholder',
      [DataSourceName.SEEKING_ALPHA]: 'placeholder',
      [DataSourceName.REUTERS]: 'placeholder'
    };
  }

  /**
   * Get API key for a specific data source
   */
  private getApiKeyForSource(source: DataSourceName): string {
    if (!this.apiKeysConfig) {
      console.warn('⚠️ API keys configuration not loaded, using environment variables');
      return process.env[`${source.toUpperCase()}_API_KEY`] || '';
    }
    
    return this.configLoader.getApiKey(this.apiKeysConfig, source);
  }

  /**
   * Get environment configuration
   */
  private getEnvironmentConfig() {
    if (!this.apiKeysConfig) {
      return {
        mode: (process.env.SIGNAL_DATA_MODE as 'mock' | 'real') || 'mock',
        fallback_to_mock: true
      };
    }
    
    const environment = process.env.NODE_ENV || 'development';
    return this.configLoader.getEnvironmentConfig(this.apiKeysConfig, environment);
  }

  /**
   * Get API keys configuration status
   */
  getApiKeysStatus(): Record<DataSourceName, { hasKey: boolean; keyLength: number }> {
    const status: Record<DataSourceName, { hasKey: boolean; keyLength: number }> = {} as any;
    
    for (const source of Object.values(DataSourceName)) {
      const apiKey = this.getApiKeyForSource(source);
      status[source] = {
        hasKey: apiKey.length > 0,
        keyLength: apiKey.length
      };
    }
    
    return status;
  }
}