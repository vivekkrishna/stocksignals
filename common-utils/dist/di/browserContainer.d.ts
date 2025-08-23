/**
 * Browser-specific dependency injection container
 * Uses embedded configuration instead of YAML loading
 */
import { Container } from 'inversify';
import 'reflect-metadata';
import { IMultiSourceConfigService } from './interfaces';
/**
 * Create and configure the browser-specific DI container
 */
export declare function createBrowserContainer(): Container;
/**
 * Browser container instance
 */
export declare const browserContainer: Container;
/**
 * Convenience function to get the multi-source config service
 */
export declare function getBrowserMultiSourceConfigService(): IMultiSourceConfigService;
/**
 * Convenience function to get configured stocks (browser)
 */
export declare function getBrowserConfiguredStocks(): Promise<string[]>;
/**
 * Convenience function to get stock info (browser)
 */
export declare function getBrowserStockInfo(): Promise<import("./interfaces").StockInfo[]>;
/**
 * Convenience function to get multi-source config (browser)
 */
export declare function getBrowserMultiSourceConfig(): Promise<import("..").MultiSourceConfig>;
//# sourceMappingURL=browserContainer.d.ts.map