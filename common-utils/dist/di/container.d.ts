/**
 * Shared dependency injection container for common-utils
 */
import { Container } from 'inversify';
import 'reflect-metadata';
import { IMultiSourceConfigService } from './interfaces';
/**
 * Create and configure the shared common-utils DI container
 */
export declare function createCommonContainer(): Container;
/**
 * Default shared container instance
 */
export declare const commonContainer: Container;
/**
 * Convenience function to get the multi-source config service
 */
export declare function getMultiSourceConfigService(): IMultiSourceConfigService;
/**
 * Convenience function to get configured stocks
 */
export declare function getConfiguredStocks(): Promise<string[]>;
/**
 * Convenience function to get stock info
 */
export declare function getStockInfo(): Promise<import("./interfaces").StockInfo[]>;
/**
 * Convenience function to get multi-source config
 */
export declare function getMultiSourceConfig(): Promise<import("..").MultiSourceConfig>;
//# sourceMappingURL=container.d.ts.map