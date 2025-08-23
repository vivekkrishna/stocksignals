/**
 * Browser-specific configuration service
 * Uses embedded configuration that matches YAML file
 */

import { injectable } from 'inversify';
import { IMultiSourceConfigService } from '../di/interfaces';
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';

export interface StockInfo {
  symbol: string;
  name: string;
  sector: string;
  sources: DataSourceName[];
}

@injectable()
export class BrowserConfigService implements IMultiSourceConfigService {
  private config: MultiSourceConfig;

  constructor() {
    // Embedded configuration that matches the YAML file exactly
    this.config = {
      streams: {
        UNH: {
          name: "UnitedHealth Group",
          sector: "Healthcare",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        MDB: {
          name: "MongoDB",
          sector: "Technology",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        MRVL: {
          name: "Marvell Technology",
          sector: "Semiconductors",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        SNOW: {
          name: "Snowflake",
          sector: "Cloud/Data",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        AAPL: {
          name: "Apple Inc.",
          sector: "Technology",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        TSLA: {
          name: "Tesla Inc.",
          sector: "Automotive",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        NVDA: {
          name: "NVIDIA Corporation",
          sector: "Semiconductors",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        }
      }
    };
    
    console.log('🌐 BrowserConfigService initialized with embedded config');
  }

  /**
   * Get the multi-source configuration
   */
  async getConfig(): Promise<MultiSourceConfig> {
    return this.config;
  }

  /**
   * Get list of configured stock symbols
   */
  async getConfiguredStocks(): Promise<string[]> {
    return Object.keys(this.config.streams);
  }

  /**
   * Get detailed stock information
   */
  async getStockInfo(): Promise<StockInfo[]> {
    return Object.entries(this.config.streams).map(([symbol, stockConfig]) => ({
      symbol,
      name: stockConfig.name || `${symbol} Inc.`,
      sector: stockConfig.sector || 'Unknown',
      sources: stockConfig.sources.map(s => s.name)
    }));
  }

  /**
   * Check if a stock is configured
   */
  async isStockConfigured(symbol: string): Promise<boolean> {
    return symbol in this.config.streams;
  }

  /**
   * Get sources for a specific stock
   */
  async getStockSources(symbol: string): Promise<string[]> {
    const stockConfig = this.config.streams[symbol];
    return stockConfig ? stockConfig.sources.map(s => s.name) : [];
  }

  /**
   * Reload configuration (no-op for browser)
   */
  async reloadConfig(): Promise<void> {
    console.log('🔄 Configuration reload not supported in browser environment');
  }
}