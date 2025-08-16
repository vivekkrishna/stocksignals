import { injectable } from 'inversify';
import { MultiSourceConfig, StockSourceConfig, SourceConfig, DataSourceName, ApiKeysConfig } from '@stock-trading-assistant/common-utils';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';

@injectable()
export class ConfigurationLoader {
  
  /**
   * Load multi-source configuration from YAML file
   */
  async loadFromFile(configPath: string): Promise<MultiSourceConfig> {
    try {
      const absolutePath = path.resolve(configPath);
      
      if (!fs.existsSync(absolutePath)) {
        throw new Error(`Configuration file not found: ${absolutePath}`);
      }

      const fileContent = fs.readFileSync(absolutePath, 'utf8');
      const config = yaml.load(fileContent) as MultiSourceConfig;
      
      this.validateConfiguration(config);
      
      console.log(`✅ Loaded multi-source configuration from ${configPath}`);
      console.log(`📊 Configured stocks: ${Object.keys(config.streams).join(', ')}`);
      
      return config;
    } catch (error) {
      console.error(`❌ Failed to load configuration from ${configPath}:`, error);
      throw error;
    }
  }

  /**
   * Load default configuration for development
   */
  async loadDefault(): Promise<MultiSourceConfig> {
    console.log('🔧 Loading default multi-source configuration...');
    
    const defaultConfig: MultiSourceConfig = {
      streams: {
        AAPL: {
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        TSLA: {
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.FINANCIAL_MODELING_PREP }
          ]
        },
        NVDA: {
          sources: [
            { name: DataSourceName.BENZINGA }
          ]
        }
      }
    };

    this.validateConfiguration(defaultConfig);
    
    console.log('✅ Default configuration loaded');
    console.log(`📊 Default stocks: ${Object.keys(defaultConfig.streams).join(', ')}`);
    
    return defaultConfig;
  }

  /**
   * Validate configuration structure and content
   */
  private validateConfiguration(config: MultiSourceConfig): void {
    if (!config || typeof config !== 'object') {
      throw new Error('Configuration must be an object');
    }

    if (!config.streams || typeof config.streams !== 'object') {
      throw new Error('Configuration must have a "streams" object');
    }

    const stocks = Object.keys(config.streams);
    if (stocks.length === 0) {
      throw new Error('Configuration must have at least one stock configured');
    }

    for (const [symbol, stockConfig] of Object.entries(config.streams)) {
      this.validateStockConfig(symbol, stockConfig);
    }

    console.log(`✅ Configuration validation passed for ${stocks.length} stocks`);
  }

  /**
   * Validate individual stock configuration
   */
  private validateStockConfig(symbol: string, config: StockSourceConfig): void {
    if (!config || typeof config !== 'object') {
      throw new Error(`Stock configuration for ${symbol} must be an object`);
    }

    if (!config.sources || !Array.isArray(config.sources)) {
      throw new Error(`Stock ${symbol} must have a "sources" array`);
    }

    if (config.sources.length === 0) {
      throw new Error(`Stock ${symbol} must have at least one source configured`);
    }

    for (const [index, source] of config.sources.entries()) {
      this.validateSourceConfig(symbol, index, source);
    }
  }

  /**
   * Validate individual source configuration
   */
  private validateSourceConfig(symbol: string, index: number, config: SourceConfig): void {
    if (!config || typeof config !== 'object') {
      throw new Error(`Source ${index} for ${symbol} must be an object`);
    }

    if (!config.name || typeof config.name !== 'string' || config.name.trim() === '') {
      throw new Error(`Source ${index} for ${symbol} must have a non-empty "name" string`);
    }

    // Validate that the source name is a valid enum value
    const validSourceNames = Object.values(DataSourceName);
    if (!validSourceNames.includes(config.name as DataSourceName)) {
      throw new Error(
        `Invalid source name "${config.name}" for ${symbol}. Valid sources: ${validSourceNames.join(', ')}`
      );
    }
  }

  /**
   * Get configured stocks from a configuration
   */
  getConfiguredStocks(config: MultiSourceConfig): string[] {
    return Object.keys(config.streams);
  }

  /**
   * Get sources for a specific stock
   */
  getStockSources(config: MultiSourceConfig, symbol: string): SourceConfig[] {
    const stockConfig = config.streams[symbol];
    if (!stockConfig) {
      throw new Error(`No configuration found for stock: ${symbol}`);
    }
    return stockConfig.sources;
  }

  /**
   * Get all unique source names across all stocks
   */
  getAllSourceNames(config: MultiSourceConfig): string[] {
    const sourceNames = new Set<string>();
    
    for (const stockConfig of Object.values(config.streams)) {
      for (const source of stockConfig.sources) {
        sourceNames.add(source.name);
      }
    }
    
    return Array.from(sourceNames);
  }

  /**
   * Load API keys configuration from YAML file
   */
  async loadApiKeysFromFile(configPath: string): Promise<ApiKeysConfig> {
    try {
      const absolutePath = path.resolve(configPath);
      
      if (!fs.existsSync(absolutePath)) {
        throw new Error(`API keys configuration file not found: ${absolutePath}`);
      }

      let fileContent = fs.readFileSync(absolutePath, 'utf8');
      
      // Replace environment variable placeholders
      fileContent = this.replaceEnvironmentVariables(fileContent);
      
      const config = yaml.load(fileContent) as ApiKeysConfig;
      
      this.validateApiKeysConfiguration(config);
      
      console.log(`✅ Loaded API keys configuration from ${configPath}`);
      
      return config;
    } catch (error) {
      console.error(`❌ Failed to load API keys configuration from ${configPath}:`, error);
      throw error;
    }
  }

  /**
   * Load default API keys configuration for development
   */
  async loadDefaultApiKeys(): Promise<ApiKeysConfig> {
    console.log('🔧 Loading default API keys configuration...');
    
    const defaultConfig: ApiKeysConfig = {
      api_keys: {
        [DataSourceName.BENZINGA]: process.env.BENZINGA_API_KEY || '',
        [DataSourceName.ALPHA_VANTAGE]: process.env.ALPHA_VANTAGE_API_KEY || '',
        [DataSourceName.FINANCIAL_MODELING_PREP]: process.env.FINANCIAL_MODELING_PREP_API_KEY || '',
        [DataSourceName.SEEKING_ALPHA]: process.env.SEEKING_ALPHA_API_KEY || '',
        [DataSourceName.REUTERS]: process.env.REUTERS_API_KEY || ''
      },
      environments: {
        development: {
          mode: 'mock',
          fallback_to_mock: true
        },
        production: {
          mode: 'real',
          fallback_to_mock: false
        },
        testing: {
          mode: 'mock',
          fallback_to_mock: true
        }
      }
    };

    this.validateApiKeysConfiguration(defaultConfig);
    
    console.log('✅ Default API keys configuration loaded');
    
    return defaultConfig;
  }

  /**
   * Replace environment variable placeholders in configuration content
   */
  private replaceEnvironmentVariables(content: string): string {
    return content.replace(/\$\{([^}]+)\}/g, (match, envVar) => {
      const value = process.env[envVar];
      if (value === undefined) {
        console.warn(`⚠️ Environment variable ${envVar} not found, using empty string`);
        return '';
      }
      return value;
    });
  }

  /**
   * Validate API keys configuration
   */
  private validateApiKeysConfiguration(config: ApiKeysConfig): void {
    if (!config || typeof config !== 'object') {
      throw new Error('API keys configuration must be an object');
    }

    if (!config.api_keys || typeof config.api_keys !== 'object') {
      throw new Error('API keys configuration must have an "api_keys" object');
    }

    if (!config.environments || typeof config.environments !== 'object') {
      throw new Error('API keys configuration must have an "environments" object');
    }

    // Validate that all required data sources have entries (even if empty)
    const requiredSources = Object.values(DataSourceName);
    for (const source of requiredSources) {
      if (!(source in config.api_keys)) {
        throw new Error(`Missing API key entry for data source: ${source}`);
      }
    }

    // Validate environment configurations
    const requiredEnvs = ['development', 'production', 'testing'];
    for (const env of requiredEnvs) {
      if (!(env in config.environments)) {
        throw new Error(`Missing environment configuration: ${env}`);
      }
      
      const envConfig = config.environments[env as keyof typeof config.environments];
      if (!envConfig.mode || !['mock', 'real'].includes(envConfig.mode)) {
        throw new Error(`Invalid mode for environment ${env}: must be 'mock' or 'real'`);
      }
      
      if (typeof envConfig.fallback_to_mock !== 'boolean') {
        throw new Error(`Invalid fallback_to_mock for environment ${env}: must be boolean`);
      }
    }

    console.log('✅ API keys configuration validation passed');
  }

  /**
   * Get API key for a specific data source
   */
  getApiKey(config: ApiKeysConfig, source: DataSourceName): string {
    return config.api_keys[source] || '';
  }

  /**
   * Get environment configuration
   */
  getEnvironmentConfig(config: ApiKeysConfig, environment: string = 'development') {
    const env = environment as keyof typeof config.environments;
    return config.environments[env] || config.environments.development;
  }
}