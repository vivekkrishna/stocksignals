/**
 * Multi-source configuration service implementation
 * Loads configuration from YAML file as single source of truth using deserializer
 */

import { injectable } from 'inversify';
import { IMultiSourceConfigService } from '../di/interfaces';
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';
// YamlConfigDeserializer imported dynamically to avoid Node.js dependencies in browser

export interface StockInfo {
    symbol: string;
    name: string;
    sector: string;
    sources: DataSourceName[];
}

@injectable()
export class MultiSourceConfigService implements IMultiSourceConfigService {
    private config: MultiSourceConfig | null = null;
    private initialized = false;

    /**
     * Initialize the service by loading configuration
     */
    private async ensureInitialized(): Promise<void> {
        if (!this.initialized) {
            this.config = await this.loadConfig();
            this.initialized = true;
            console.log('✅ MultiSourceConfigService initialized');
        }
    }

    /**
     * Load configuration using YAML deserializer or fallback
     */
    private async loadConfig(): Promise<MultiSourceConfig> {
        // Check if we're in Node.js environment
        if (typeof process !== 'undefined' && process.versions && process.versions.node) {
            try {
                // Node.js environment - dynamically import and use YAML deserializer
                const { YamlConfigDeserializer } = await import('./YamlConfigDeserializer');
                return await YamlConfigDeserializer.deserialize();
            } catch (error) {
                console.warn('⚠️ Failed to load from YAML, using fallback config:', error);
                const { YamlConfigDeserializer } = await import('./YamlConfigDeserializer');
                return YamlConfigDeserializer.getFallbackConfig();
            }
        } else {
            // Browser environment - use embedded fallback config
            console.log('🌐 Browser environment detected, using embedded fallback config');
            return await this.getEmbeddedFallbackConfig();
        }
    }

    /**
     * Get the loaded multi-source configuration
     */
    async getConfig(): Promise<MultiSourceConfig> {
        await this.ensureInitialized();
        return this.config!;
    }

    /**
     * Get list of configured stock symbols
     */
    async getConfiguredStocks(): Promise<string[]> {
        const config = await this.getConfig();
        return Object.keys(config.streams);
    }

    /**
     * Get detailed stock information
     */
    async getStockInfo(): Promise<StockInfo[]> {
        const config = await this.getConfig();
        return Object.entries(config.streams).map(([symbol, stockConfig]) => ({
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
        const config = await this.getConfig();
        return symbol in config.streams;
    }

    /**
     * Get sources for a specific stock
     */
    async getStockSources(symbol: string): Promise<string[]> {
        const config = await this.getConfig();
        const stockConfig = config.streams[symbol];
        return stockConfig ? stockConfig.sources.map(s => s.name) : [];
    }

    /**
     * Reload configuration
     */
    async reloadConfig(): Promise<void> {
        this.initialized = false;
        await this.ensureInitialized();
        console.log('🔄 Configuration reloaded');
    }

    /**
     * Get embedded fallback configuration for browser environment
     * Uses build-time generated config from YAML
     */
    private async getEmbeddedFallbackConfig(): Promise<MultiSourceConfig> {
        try {
            const { GENERATED_BROWSER_CONFIG } = await import('../config/generated-browser-config');
            return GENERATED_BROWSER_CONFIG;
        } catch (error) {
            console.error('❌ Failed to load generated browser config:', error);
            // Ultimate fallback with minimal config
            return {
                streams: {
                    AAPL: {
                        name: "Apple Inc.",
                        sector: "Technology",
                        sources: [{ name: DataSourceName.BENZINGA }]
                    }
                }
            };
        }
    }
}