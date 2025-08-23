/**
 * Multi-source configuration service implementation
 * Loads configuration from YAML file as single source of truth using deserializer
 */
import { IMultiSourceConfigService } from '../di/interfaces';
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';
export interface StockInfo {
    symbol: string;
    name: string;
    sector: string;
    sources: DataSourceName[];
}
export declare class MultiSourceConfigService implements IMultiSourceConfigService {
    private config;
    private initialized;
    /**
     * Initialize the service by loading configuration
     */
    private ensureInitialized;
    /**
     * Load configuration using YAML deserializer or fallback
     */
    private loadConfig;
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
     * Reload configuration
     */
    reloadConfig(): Promise<void>;
    /**
     * Get embedded fallback configuration for browser environment
     * Uses build-time generated config from YAML
     */
    private getEmbeddedFallbackConfig;
}
//# sourceMappingURL=MultiSourceConfigService.d.ts.map