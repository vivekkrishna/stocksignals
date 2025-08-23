/**
 * Multi-source configuration interfaces for the Stock Trading Assistant
 */

export interface MultiSourceConfig {
    streams: Record<string, StockSourceConfig>;
}

export interface StockSourceConfig {
    name?: string;
    sector?: string;
    sources: SourceConfig[];
}

export enum DataSourceName {
    BENZINGA = 'benzinga',
    ALPHA_VANTAGE = 'alpha_vantage',
    FINANCIAL_MODELING_PREP = 'financial_modeling_prep',
    SEEKING_ALPHA = 'seeking_alpha',
    REUTERS = 'reuters'
}

export interface SourceConfig {
    name: DataSourceName;
    // Future expansion: type, weight, enabled, aggregation_strategy, signal_threshold
}

export interface ApiKeysConfig {
    api_keys: Record<DataSourceName, string>;
    environments: {
        development: EnvironmentConfig;
        production: EnvironmentConfig;
        testing: EnvironmentConfig;
    };
}

export interface EnvironmentConfig {
    mode: 'mock' | 'real';
    fallback_to_mock: boolean;
}

export interface SourceRegistry {
    registerSource(name: string, factory: () => ISignalDataSource): void;
    createSource(name: string): ISignalDataSource;
    getAvailableSources(): string[];
    hasSource(name: string): boolean;
    getStats(): { totalSources: number; sourceNames: string[] };
}

export interface MultiSourceStreamManager {
    loadConfiguration(config: MultiSourceConfig): Promise<void>;
    subscribeToStock(symbol: string): Promise<void>;
    unsubscribeFromStock(symbol: string): Promise<void>;
    onAggregatedData(callback: (data: AggregatedDataPoint) => void): void;
    getSourceHealth(symbol: string): Record<string, ExtendedHealthStatus>;
}

export interface IStockKnowledgeService {
    ingestNewsData(stockSymbol: string, dataPoint: DataPoint): Promise<void>;
    queryStockContext(stockSymbol: string, query: string, limit?: number): Promise<any[]>;
    generateEnhancedAnalysis(stockSymbol: string, currentSignal: any, historicalContext: any[]): Promise<string>;
}

export interface AggregatedDataPoint {
    symbol: string;
    timestamp: Date;
    type: 'price' | 'news' | 'earnings' | 'guidance' | 'volume' | 'technical';
    sources: DataPoint[]; // Array of data points from different sources
    primarySource: string; // Source used for primary signal
}

export interface ExtendedHealthStatus {
    status: 'healthy' | 'degraded' | 'unhealthy' | 'disconnected';
    lastUpdate: Date;
    uptime: number;
    responseTime: number;
    errorCount: number;
}

// Import existing interfaces to avoid circular dependencies
import { ISignalDataSource } from './ISignalDataSource';
import { DataPoint, HealthStatus } from './DataSource';