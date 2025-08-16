/**
 * Health status enumeration for data sources
 */
export declare enum HealthStatus {
    HEALTHY = "healthy",
    DEGRADED = "degraded",
    UNHEALTHY = "unhealthy",
    DISCONNECTED = "disconnected"
}
/**
 * Core interface for all data sources in the system
 * Provides standardized methods for connecting, subscribing, and monitoring data sources
 */
export interface DataSource {
    /**
     * Establish connection to the data source
     * @throws Error if connection fails
     */
    connect(): Promise<void>;
    /**
     * Subscribe to data updates for specified stock symbols
     * @param symbols Array of stock symbols to monitor
     */
    subscribe(symbols: string[]): void;
    /**
     * Register callback for incoming data
     * @param callback Function to handle incoming data points
     */
    onData(callback: (data: DataPoint) => void): void;
    /**
     * Get current health status of the data source
     * @returns Current health status
     */
    getHealthStatus(): HealthStatus;
    /**
     * Disconnect from the data source and cleanup resources
     */
    disconnect(): Promise<void>;
    /**
     * Get the name/identifier of this data source
     */
    getSourceName(): string;
}
/**
 * Standardized data structure for all incoming market data
 */
export interface DataPoint {
    /** Stock symbol (e.g., 'AAPL', 'GOOGL') */
    symbol: string;
    /** Timestamp when the data was generated */
    timestamp: Date;
    /** Type of data being provided */
    type: 'price' | 'news' | 'earnings' | 'guidance' | 'volume' | 'technical';
    /** The actual data payload - structure varies by type */
    data: unknown;
    /** Source identifier for traceability */
    source: string;
    /** Confidence score (0-1) indicating data reliability */
    confidence: number;
    /** Optional metadata for additional context */
    metadata?: Record<string, unknown>;
}
//# sourceMappingURL=DataSource.d.ts.map