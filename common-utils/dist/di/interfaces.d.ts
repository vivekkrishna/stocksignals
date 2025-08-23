/**
 * Shared service interfaces for dependency injection
 */
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';
export interface StockInfo {
    symbol: string;
    name: string;
    sector: string;
    sources: DataSourceName[];
}
/**
 * Service for loading and managing multi-source configuration
 */
export interface IMultiSourceConfigService {
    /**
     * Get the loaded multi-source configuration
     */
    getConfig(): Promise<MultiSourceConfig>;
    /**
     * Get list of configured stock symbols
     */
    getConfiguredStocks(): Promise<string[]>;
    /**
     * Get detailed stock information
     */
    getStockInfo(): Promise<StockInfo[]>;
    /**
     * Check if a stock is configured
     */
    isStockConfigured(symbol: string): Promise<boolean>;
    /**
     * Get sources for a specific stock
     */
    getStockSources(symbol: string): Promise<string[]>;
    /**
     * Reload configuration (if supported in environment)
     */
    reloadConfig(): Promise<void>;
}
/**
 * Service for loading configuration from different sources
 */
export interface IConfigurationLoader {
    /**
     * Load configuration from the appropriate source (YAML file or embedded)
     */
    loadConfig(): Promise<MultiSourceConfig>;
    /**
     * Check if configuration can be reloaded dynamically
     */
    canReload(): boolean;
}
/**
 * Service for stock information and metadata
 */
export interface IStockInfoService {
    /**
     * Get stock information by symbol
     */
    getStockInfo(symbol: string): StockInfo | null;
    /**
     * Get all available stock information
     */
    getAllStockInfo(): StockInfo[];
    /**
     * Search stocks by name or symbol
     */
    searchStocks(query: string): StockInfo[];
}
/**
 * Service for validating configuration and data
 */
export interface IValidationService {
    /**
     * Validate multi-source configuration structure
     */
    validateConfig(config: any): {
        isValid: boolean;
        errors: string[];
    };
    /**
     * Validate stock symbol format
     */
    validateStockSymbol(symbol: string): boolean;
    /**
     * Validate data source configuration
     */
    validateDataSource(source: any): boolean;
}
/**
 * Service for detecting runtime environment
 */
export interface IEnvironmentDetector {
    /**
     * Check if running in browser environment
     */
    isBrowser(): boolean;
    /**
     * Check if running in Node.js environment
     */
    isNode(): boolean;
    /**
     * Get environment type
     */
    getEnvironment(): 'browser' | 'node' | 'unknown';
}
//# sourceMappingURL=interfaces.d.ts.map