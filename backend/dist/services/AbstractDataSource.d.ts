import { DataSource, DataPoint, HealthStatus } from '../interfaces/DataSource';
import { HttpClient, HttpClientConfig } from './HttpClient';
import { EventEmitter } from 'events';
/**
 * Connection state enumeration
 */
export declare enum ConnectionState {
    DISCONNECTED = "disconnected",
    CONNECTING = "connecting",
    CONNECTED = "connected",
    RECONNECTING = "reconnecting",
    FAILED = "failed"
}
/**
 * Connection method enumeration for fallback chain
 */
export declare enum ConnectionMethod {
    WEBSOCKET = "websocket",
    SSE = "sse",
    HTTP_POLLING = "http_polling"
}
/**
 * Stock priority level for resource allocation
 */
export declare enum StockPriority {
    FOCUS = "focus",// 5-10 high-priority stocks
    GENERAL = "general"
}
/**
 * Connection metrics for monitoring
 */
export interface ConnectionMetrics {
    /** Total number of connection attempts */
    connectionAttempts: number;
    /** Number of successful connections */
    successfulConnections: number;
    /** Number of failed connections */
    failedConnections: number;
    /** Last connection attempt timestamp */
    lastConnectionAttempt?: Date;
    /** Last successful connection timestamp */
    lastSuccessfulConnection?: Date;
    /** Current uptime in milliseconds */
    uptime: number;
    /** Total data points received */
    dataPointsReceived: number;
    /** Data points received in the last minute */
    recentDataPoints: number;
    /** Focus stock data points received */
    focusStockDataPoints: number;
    /** General stock data points received */
    generalStockDataPoints: number;
    /** Current connection method being used */
    currentConnectionMethod: ConnectionMethod;
    /** Connection method fallback attempts */
    fallbackAttempts: number;
}
/**
 * Focus stock configuration
 */
export interface FocusStockConfig {
    /** List of focus stock symbols (5-10 high-priority stocks) */
    symbols: string[];
    /** Dedicated connection pool size for focus stocks */
    connectionPoolSize: number;
    /** Priority processing weight (higher = more resources) */
    priorityWeight: number;
}
/**
 * WebSocket connection configuration
 */
export interface WebSocketConfig {
    /** WebSocket endpoint URL */
    url: string;
    /** Connection timeout in milliseconds */
    timeout?: number;
    /** Heartbeat interval in milliseconds */
    heartbeatInterval?: number;
    /** Maximum message queue size */
    maxQueueSize?: number;
}
/**
 * Server-Sent Events configuration
 */
export interface SSEConfig {
    /** SSE endpoint URL */
    url: string;
    /** Connection timeout in milliseconds */
    timeout?: number;
    /** Retry interval in milliseconds */
    retryInterval?: number;
}
/**
 * Configuration for data source connection management
 */
export interface DataSourceConfig {
    /** Name identifier for this data source */
    name: string;
    /** HTTP client configuration */
    httpConfig?: HttpClientConfig;
    /** Connection timeout in milliseconds */
    connectionTimeout?: number;
    /** Health check interval in milliseconds */
    healthCheckInterval?: number;
    /** Maximum reconnection attempts */
    maxReconnectAttempts?: number;
    /** Base delay between reconnection attempts in milliseconds */
    reconnectDelay?: number;
    /** Whether to automatically reconnect on connection loss */
    autoReconnect?: boolean;
    /** WebSocket configuration for real-time data */
    webSocketConfig?: WebSocketConfig;
    /** Server-Sent Events configuration for news feeds */
    sseConfig?: SSEConfig;
    /** Focus stock configuration for priority processing */
    focusStockConfig?: FocusStockConfig;
    /** Connection method preference order */
    connectionMethodOrder?: ConnectionMethod[];
}
/**
 * Required configuration with defaults applied
 */
interface RequiredDataSourceConfig {
    name: string;
    httpConfig: HttpClientConfig;
    connectionTimeout: number;
    healthCheckInterval: number;
    maxReconnectAttempts: number;
    reconnectDelay: number;
    autoReconnect: boolean;
    webSocketConfig: WebSocketConfig | undefined;
    sseConfig: SSEConfig | undefined;
    focusStockConfig: FocusStockConfig;
    connectionMethodOrder: ConnectionMethod[];
}
/**
 * Abstract base class for all data sources providing common connection management,
 * health monitoring, retry logic, and focus stock optimization
 */
export declare abstract class AbstractDataSource extends EventEmitter implements DataSource {
    protected readonly config: RequiredDataSourceConfig;
    protected readonly httpClient: HttpClient;
    protected connectionState: ConnectionState;
    protected healthStatus: HealthStatus;
    protected dataCallback?: (data: DataPoint) => void;
    protected subscribedSymbols: string[];
    protected focusStocks: Set<string>;
    protected generalStocks: Set<string>;
    protected metrics: ConnectionMetrics;
    protected healthCheckTimer: NodeJS.Timeout | undefined;
    protected reconnectTimer: NodeJS.Timeout | undefined;
    protected metricsInterval: NodeJS.Timeout | undefined;
    protected reconnectAttempts: number;
    protected connectionStartTime: Date | undefined;
    protected currentConnectionMethod: ConnectionMethod;
    protected webSocket: any | undefined;
    protected sseConnection: any | undefined;
    protected connectionPools: Map<StockPriority, Set<string>>;
    constructor(config: DataSourceConfig);
    /**
     * Establish connection to the data source using fallback chain
     */
    connect(): Promise<void>;
    /**
     * Disconnect from the data source and cleanup resources
     */
    disconnect(): Promise<void>;
    /**
     * Subscribe to data updates for specified stock symbols with focus stock prioritization
     */
    subscribe(symbols: string[]): void;
    /**
     * Add symbols to focus stock list for priority processing
     */
    addFocusStocks(symbols: string[]): void;
    /**
     * Remove symbols from focus stock list
     */
    removeFocusStocks(symbols: string[]): void;
    /**
     * Get current focus stocks
     */
    getFocusStocks(): string[];
    /**
     * Register callback for incoming data
     */
    onData(callback: (data: DataPoint) => void): void;
    /**
     * Get current health status of the data source
     */
    getHealthStatus(): HealthStatus;
    /**
     * Get the name/identifier of this data source
     */
    getSourceName(): string;
    /**
     * Get current connection metrics
     */
    getConnectionMetrics(): ConnectionMetrics;
    /**
     * Get current connection state
     */
    getConnectionState(): ConnectionState;
    /**
     * Protected method to emit data points to registered callback with focus stock prioritization
     */
    protected emitDataPoint(dataPoint: DataPoint): void;
    /**
     * Protected method to handle connection errors
     */
    protected handleConnectionError(error: Error): void;
    /**
     * Start health monitoring
     */
    private startHealthMonitoring;
    /**
     * Schedule reconnection attempt
     */
    private scheduleReconnection;
    /**
     * Categorize stocks into focus and general categories
     */
    private categorizeStocks;
    /**
     * Update connection pools based on current stock categorization
     */
    private updateConnectionPools;
    /**
     * Connect using specific method with timeout
     */
    private connectWithMethod;
    /**
     * Establish connection using WebSocket
     */
    private establishWebSocketConnection;
    /**
     * Establish connection using Server-Sent Events
     */
    private establishSSEConnection;
    /**
     * Handle WebSocket messages
     */
    protected handleWebSocketMessage(data: any): void;
    /**
     * Handle SSE messages
     */
    protected handleSSEMessage(data: any): void;
    /**
     * Establish connection using the specified method
     * This method should be implemented by concrete data source classes
     */
    protected establishConnectionWithMethod(method: ConnectionMethod): Promise<void>;
    /**
     * Establish the actual connection to the data source (HTTP polling fallback)
     * This method should be implemented by concrete data source classes
     */
    protected abstract establishConnection(): Promise<void>;
    /**
     * Perform the actual disconnection from the data source
     * This method should be implemented by concrete data source classes
     */
    protected abstract performDisconnection(): Promise<void>;
    /**
     * Subscribe to data for the specified symbols
     * This method should be implemented by concrete data source classes
     */
    protected abstract performSubscription(symbols: string[]): Promise<void>;
    /**
     * Perform a health check to verify the connection is working
     * This method should be implemented by concrete data source classes
     * @returns Promise that resolves to true if healthy, false otherwise
     */
    protected abstract performHealthCheck(): Promise<boolean>;
}
export {};
//# sourceMappingURL=AbstractDataSource.d.ts.map