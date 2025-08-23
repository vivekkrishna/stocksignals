/**
 * Browser-specific dependency injection container
 * Uses embedded configuration instead of YAML loading
 */

import { Container } from 'inversify';
import 'reflect-metadata';

import { COMMON_TYPES } from './types';
import { IMultiSourceConfigService } from './interfaces';

// Browser-specific service implementation
import { BrowserConfigService } from '../services/BrowserConfigService';

/**
 * Create and configure the browser-specific DI container
 */
export function createBrowserContainer(): Container {
  const container = new Container();

  // Configuration services - browser version
  container.bind<IMultiSourceConfigService>(COMMON_TYPES.MultiSourceConfigService)
    .to(BrowserConfigService)
    .inSingletonScope();

  return container;
}

/**
 * Browser container instance
 */
export const browserContainer = createBrowserContainer();

/**
 * Convenience function to get the multi-source config service
 */
export function getBrowserMultiSourceConfigService(): IMultiSourceConfigService {
  return browserContainer.get<IMultiSourceConfigService>(COMMON_TYPES.MultiSourceConfigService);
}

/**
 * Convenience function to get configured stocks (browser)
 */
export async function getBrowserConfiguredStocks(): Promise<string[]> {
  const configService = getBrowserMultiSourceConfigService();
  return await configService.getConfiguredStocks();
}

/**
 * Convenience function to get stock info (browser)
 */
export async function getBrowserStockInfo() {
  const configService = getBrowserMultiSourceConfigService();
  return await configService.getStockInfo();
}

/**
 * Convenience function to get multi-source config (browser)
 */
export async function getBrowserMultiSourceConfig() {
  const configService = getBrowserMultiSourceConfigService();
  return await configService.getConfig();
}