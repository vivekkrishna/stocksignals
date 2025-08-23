import { injectable, inject } from 'inversify';
import { 
  SourceRegistry, 
  DataSourceName, 
  ISignalDataSource,
  ISignalDataSourceConfig
} from '@stock-trading-assistant/common-utils';
import { TYPES } from '../../di/types';
import { BenzingaSignalDataSource } from '../data-sources/BenzingaSignalDataSource';
import { MockSignalDataSource } from '../data-sources/MockSignalDataSource';
import { SecretsService } from '../aws/SecretsService';

/**
 * DataSourceRegistrar is responsible for mapping DataSourceName enum values
 * to their actual implementation classes in the dependency injection system.
 */
@injectable()
export class DataSourceRegistrar {
  private apiKeys: Record<DataSourceName, string> | null = null;
  
  constructor(
    @inject(TYPES.SourceRegistry) private sourceRegistry: SourceRegistry,
    @inject(TYPES.DataSourceConfig) private config: ISignalDataSourceConfig,
    @inject(TYPES.SecretsService) private secretsService: SecretsService
  ) {}

  /**
   * Register all available data source implementations
   */
  async registerAllSources(): Promise<void> {
    console.log('🔧 Registering data source implementations...');

    // Load API keys from AWS Secrets Manager
    await this.loadApiKeys();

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
   * Load API keys from AWS Secrets Manager
   */
  private async loadApiKeys(): Promise<void> {
    try {
      this.apiKeys = await this.secretsService.getApiKeys();
      console.log('✅ API keys loaded from AWS Secrets Manager');
    } catch (error) {
      console.error('❌ Failed to load API keys from Secrets Manager:', error);
      throw error;
    }
  }

  /**
   * Create Benzinga data source instance
   */
  private createBenzingaDataSource(): ISignalDataSource {
    const apiKey = this.getApiKeyForSource(DataSourceName.BENZINGA);
    const mode = (process.env.SIGNAL_DATA_MODE as 'mock' | 'real') || 'mock';
    
    if (mode === 'real' && apiKey && apiKey.length > 0) {
      console.log('🔧 Creating real Benzinga data source');
      return new BenzingaSignalDataSource({
        ...this.config,
        apiKey,
        mode: 'real'
      });
    } else {
      if (mode === 'real' && (!apiKey || apiKey.length === 0)) {
        console.warn('⚠️ Benzinga API key not available, using mock data source');
      }
      console.log('🔧 Creating mock Benzinga data source');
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
    const mode = (process.env.SIGNAL_DATA_MODE as 'mock' | 'real') || 'mock';
    
    if (mode === 'real' && apiKey && apiKey.length > 0) {
      console.warn('⚠️ Alpha Vantage data source not implemented yet, using mock data source');
      // TODO: return new AlphaVantageSignalDataSource({ ...this.config, apiKey, mode: 'real' });
    } else {
      if (mode === 'real' && (!apiKey || apiKey.length === 0)) {
        console.warn('⚠️ Alpha Vantage API key not available, using mock data source');
      }
    }
    
    console.log('🔧 Creating mock Alpha Vantage data source');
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
    if (!this.apiKeys) {
      console.warn('⚠️ API keys not loaded, returning empty string');
      return '';
    }
    
    return this.apiKeys[source] || '';
  }

  /**
   * Get API keys status
   */
  async getApiKeysStatus(): Promise<Record<DataSourceName, { hasKey: boolean; keyLength: number }>> {
    return await this.secretsService.getApiKeysStatus();
  }
}