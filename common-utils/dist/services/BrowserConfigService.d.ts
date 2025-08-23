/**
 * Browser-specific configuration service
 * Uses embedded configuration that matches YAML file
 */
import { IMultiSourceConfigService } from '../di/interfaces';
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';
export interface StockInfo {
    symbol: string;
    name: string;
    sector: string;
    sources: DataSourceName[];
}
export declare class BrowserConfigService implements IMultiSourceConfigService {
    private config;
    constructor();
    /**
     * Get the multi-source configuration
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
     * Reload configuration (no-op for browser)
     */
    reloadConfig(): Promise<void>;
}
//# sourceMappingURL=BrowserConfigService.d.ts.map