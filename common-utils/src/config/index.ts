/**
 * Legacy configuration utilities - DEPRECATED
 * Use the DI system from '../di' instead
 */

// Re-export DI functions for backward compatibility
export { 
  getConfiguredStocks, 
  getStockInfo, 
  getMultiSourceConfig 
} from '../di/container';

// Re-export types
export type { StockInfo } from '../di/interfaces';