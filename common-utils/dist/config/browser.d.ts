/**
 * Browser-specific configuration entry point
 * This file is used by frontend applications and contains no Node.js dependencies
 */
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';
export declare const DEFAULT_MULTI_SOURCE_CONFIG: MultiSourceConfig;
/**
 * Get list of configured stock symbols
 */
export declare function getConfiguredStocks(config?: MultiSourceConfig): string[];
/**
 * Get stock information with metadata
 */
export interface StockInfo {
    symbol: string;
    name: string;
    sector: string;
    sources: DataSourceName[];
}
/**
 * Get detailed stock information
 */
export declare function getStockInfo(config?: MultiSourceConfig): StockInfo[];
/**
 * Check if a stock is configured
 */
export declare function isStockConfigured(symbol: string, config?: MultiSourceConfig): boolean;
/**
 * Get sources for a specific stock
 */
export declare function getStockSources(symbol: string, config?: MultiSourceConfig): DataSourceName[];
//# sourceMappingURL=browser.d.ts.map