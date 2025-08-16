/**
 * Shared configuration utilities for Stock Trading Assistant
 */

import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';

// Default multi-source configuration
export const DEFAULT_MULTI_SOURCE_CONFIG: MultiSourceConfig = {
  streams: {
    // Healthcare - UnitedHealth Group
    UNH: {
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    
    // Technology - MongoDB
    MDB: {
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    
    // Semiconductors - Marvell Technology
    MRVL: {
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    
    // Cloud/Data - Snowflake
    SNOW: {
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    }
  }
};

/**
 * Get list of configured stock symbols
 */
export function getConfiguredStocks(config: MultiSourceConfig = DEFAULT_MULTI_SOURCE_CONFIG): string[] {
  return Object.keys(config.streams);
}

/**
 * Get stock information with metadata
 */
export interface StockInfo {
  symbol: string;
  name: string;
  sector: string;
  sources: DataSourceName[];
}

export const STOCK_METADATA: Record<string, Omit<StockInfo, 'symbol' | 'sources'>> = {
  UNH: {
    name: 'UnitedHealth Group',
    sector: 'Healthcare'
  },
  MDB: {
    name: 'MongoDB',
    sector: 'Technology'
  },
  MRVL: {
    name: 'Marvell Technology',
    sector: 'Semiconductors'
  },
  SNOW: {
    name: 'Snowflake',
    sector: 'Cloud/Data'
  }
};

/**
 * Get detailed stock information
 */
export function getStockInfo(config: MultiSourceConfig = DEFAULT_MULTI_SOURCE_CONFIG): StockInfo[] {
  return Object.entries(config.streams).map(([symbol, stockConfig]) => ({
    symbol,
    name: STOCK_METADATA[symbol]?.name || symbol,
    sector: STOCK_METADATA[symbol]?.sector || 'Unknown',
    sources: stockConfig.sources.map(s => s.name)
  }));
}

/**
 * Check if a stock is configured
 */
export function isStockConfigured(symbol: string, config: MultiSourceConfig = DEFAULT_MULTI_SOURCE_CONFIG): boolean {
  return symbol in config.streams;
}

/**
 * Get sources for a specific stock
 */
export function getStockSources(symbol: string, config: MultiSourceConfig = DEFAULT_MULTI_SOURCE_CONFIG): DataSourceName[] {
  const stockConfig = config.streams[symbol];
  return stockConfig ? stockConfig.sources.map(s => s.name) : [];
}