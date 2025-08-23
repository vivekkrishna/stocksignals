/**
 * Shared dependency injection container for common-utils
 */

import { Container } from 'inversify';
import 'reflect-metadata';

import { COMMON_TYPES } from './types';
import { IMultiSourceConfigService } from './interfaces';

// Service implementations
import { MultiSourceConfigService } from '../services/MultiSourceConfigService';

/**
 * Create and configure the shared common-utils DI container
 */
export function createCommonContainer(): Container {
  const container = new Container();

  // Configuration services
  container.bind<IMultiSourceConfigService>(COMMON_TYPES.MultiSourceConfigService)
    .to(MultiSourceConfigService)
    .inSingletonScope();

  return container;
}

/**
 * Default shared container instance
 */
export const commonContainer = createCommonContainer();

/**
 * Convenience function to get the multi-source config service
 */
export function getMultiSourceConfigService(): IMultiSourceConfigService {
  return commonContainer.get<IMultiSourceConfigService>(COMMON_TYPES.MultiSourceConfigService);
}

/**
 * Environment detection
 */
function isBrowserEnvironment(): boolean {
  return typeof (globalThis as any).window !== 'undefined' && typeof (globalThis as any).document !== 'undefined';
}

/**
 * Convenience function to get configured stocks
 */
export async function getConfiguredStocks(): Promise<string[]> {
  if (isBrowserEnvironment()) {
    const { getBrowserConfiguredStocks } = await import('./browserContainer');
    return getBrowserConfiguredStocks();
  } else {
    const configService = getMultiSourceConfigService();
    return await configService.getConfiguredStocks();
  }
}

/**
 * Convenience function to get stock info
 */
export async function getStockInfo() {
  if (isBrowserEnvironment()) {
    const { getBrowserStockInfo } = await import('./browserContainer');
    return getBrowserStockInfo();
  } else {
    const configService = getMultiSourceConfigService();
    return await configService.getStockInfo();
  }
}

/**
 * Convenience function to get multi-source config
 */
export async function getMultiSourceConfig() {
  if (isBrowserEnvironment()) {
    const { getBrowserMultiSourceConfig } = await import('./browserContainer');
    return getBrowserMultiSourceConfig();
  } else {
    const configService = getMultiSourceConfigService();
    return await configService.getConfig();
  }
}