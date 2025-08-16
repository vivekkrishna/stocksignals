import { DataSource, DataPoint, HealthStatus } from '../interfaces/DataSource';
import { HttpClient, HttpClientConfig } from './HttpClient';
import { EventEmitter } from 'events';

/**
 * Connection state enumeration
 */
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed'
}

/**
 * Connection method enumeration for fallback chain
 */
export enum ConnectionMethod {
  WEBSOCKET = 'websocket',
  SSE = 'sse',
  HTTP_POLLING = 'http_polling'
}

/**
 * Stock priority level for resource allocation
 */
export enum StockPriority {
  FOCUS = 'focus',      // 5-10 high-priority stocks
  GENERAL = 'general'   // All other stocks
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
export abstract class AbstractDataSource extends EventEmitter implements DataSource {
  protected readonly config: RequiredDataSourceConfig;
  protected readonly httpClient: HttpClient;
  protected connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  protected healthStatus: HealthStatus = HealthStatus.DISCONNECTED;
  protected dataCallback?: (data: DataPoint) => void;
  protected subscribedSymbols: string[] = [];
  protected focusStocks: Set<string> = new Set();
  protected generalStocks: Set<string> = new Set();
  protected metrics: ConnectionMetrics;
  protected healthCheckTimer: NodeJS.Timeout | undefined;
  protected reconnectTimer: NodeJS.Timeout | undefined;
  protected metricsInterval: NodeJS.Timeout | undefined;
  protected reconnectAttempts = 0;
  protected connectionStartTime: Date | undefined;
  protected currentConnectionMethod: ConnectionMethod = ConnectionMethod.HTTP_POLLING;
  protected webSocket: any | undefined;
  protected sseConnection: any | undefined;
  protected connectionPools: Map<StockPriority, Set<string>> = new Map();

  constructor(config: DataSourceConfig) {
    super();
    
    // Set default configuration values
    this.config = {
      name: config.name,
      httpConfig: config.httpConfig || {},
      connectionTimeout: config.connectionTimeout || 30000,
      healthCheckInterval: config.healthCheckInterval || 30000,
      maxReconnectAttempts: config.maxReconnectAttempts || 5,
      reconnectDelay: config.reconnectDelay || 5000,
      autoReconnect: config.autoReconnect !== false, // default to true
      webSocketConfig: config.webSocketConfig,
      sseConfig: config.sseConfig,
      focusStockConfig: config.focusStockConfig || {
        symbols: [],
        connectionPoolSize: 3,
        priorityWeight: 2
      },
      connectionMethodOrder: config.connectionMethodOrder || [
        ConnectionMethod.WEBSOCKET,
        ConnectionMethod.SSE,
        ConnectionMethod.HTTP_POLLING
      ]
    };

    this.httpClient = new HttpClient(this.config.httpConfig);
    
    // Initialize focus stocks
    if (this.config.focusStockConfig.symbols.length > 0) {
      this.focusStocks = new Set(this.config.focusStockConfig.symbols);
    }
    
    // Initialize connection pools
    this.connectionPools.set(StockPriority.FOCUS, new Set());
    this.connectionPools.set(StockPriority.GENERAL, new Set());
    
    // Initialize metrics
    this.metrics = {
      connectionAttempts: 0,
      successfulConnections: 0,
      failedConnections: 0,
      uptime: 0,
      dataPointsReceived: 0,
      recentDataPoints: 0,
      focusStockDataPoints: 0,
      generalStockDataPoints: 0,
      currentConnectionMethod: ConnectionMethod.HTTP_POLLING,
      fallbackAttempts: 0
    };

    // Start periodic metrics update for recent data points
    this.metricsInterval = setInterval(() => {
      this.metrics.recentDataPoints = 0;
    }, 60000); // Reset every minute
  }

  /**
   * Establish connection to the data source using fallback chain
   */
  async connect(): Promise<void> {
    if (this.connectionState === ConnectionState.CONNECTING || 
        this.connectionState === ConnectionState.CONNECTED) {
      return;
    }

    this.connectionState = ConnectionState.CONNECTING;
    this.metrics.connectionAttempts++;
    this.metrics.lastConnectionAttempt = new Date();

    // Try connection methods in order of preference
    for (const method of this.config.connectionMethodOrder) {
      try {
        await this.connectWithMethod(method);
        
        this.currentConnectionMethod = method;
        this.metrics.currentConnectionMethod = method;
        this.connectionState = ConnectionState.CONNECTED;
        this.healthStatus = HealthStatus.HEALTHY;
        this.metrics.successfulConnections++;
        this.metrics.lastSuccessfulConnection = new Date();
        this.connectionStartTime = new Date();
        this.reconnectAttempts = 0;

        // Start health monitoring
        this.startHealthMonitoring();

        // Re-subscribe to symbols if any were previously subscribed
        if (this.subscribedSymbols.length > 0) {
          await this.performSubscription(this.subscribedSymbols);
        }

        this.emit('connected', { method });
        return;

      } catch (error) {
        console.warn(`Connection method ${method} failed:`, error);
        this.metrics.fallbackAttempts++;
        
        // Continue to next method in fallback chain
        continue;
      }
    }

    // All connection methods failed
    this.connectionState = ConnectionState.FAILED;
    this.healthStatus = HealthStatus.UNHEALTHY;
    this.metrics.failedConnections++;

    // Attempt reconnection if enabled
    if (this.config.autoReconnect && this.reconnectAttempts < this.config.maxReconnectAttempts) {
      this.scheduleReconnection();
    }

    throw new Error('All connection methods failed');
  }

  /**
   * Disconnect from the data source and cleanup resources
   */
  async disconnect(): Promise<void> {
    this.connectionState = ConnectionState.DISCONNECTED;
    this.healthStatus = HealthStatus.DISCONNECTED;
    
    // Clear timers
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = undefined;
    }
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
    
    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
      this.metricsInterval = undefined;
    }

    // Close WebSocket connection
    if (this.webSocket) {
      this.webSocket.close();
      this.webSocket = undefined;
    }

    // Close SSE connection
    if (this.sseConnection) {
      this.sseConnection.close();
      this.sseConnection = undefined;
    }

    // Perform cleanup
    await this.performDisconnection();
    
    this.subscribedSymbols = [];
    this.focusStocks.clear();
    this.generalStocks.clear();
    this.connectionPools.clear();
    this.connectionStartTime = undefined;
    
    this.emit('disconnected');
  }

  /**
   * Subscribe to data updates for specified stock symbols with focus stock prioritization
   */
  subscribe(symbols: string[]): void {
    this.subscribedSymbols = [...new Set([...this.subscribedSymbols, ...symbols])];
    
    // Categorize symbols into focus and general stocks
    this.categorizeStocks(symbols);
    
    if (this.connectionState === ConnectionState.CONNECTED) {
      this.performSubscription(symbols).catch(error => {
        console.error(`Failed to subscribe to symbols ${symbols.join(', ')}:`, error);
        this.handleConnectionError(error);
      });
    }
  }

  /**
   * Add symbols to focus stock list for priority processing
   */
  addFocusStocks(symbols: string[]): void {
    symbols.forEach(symbol => {
      this.focusStocks.add(symbol);
      this.generalStocks.delete(symbol);
    });
    
    // Update connection pools
    this.updateConnectionPools();
    
    this.emit('focusStocksUpdated', { focusStocks: Array.from(this.focusStocks) });
  }

  /**
   * Remove symbols from focus stock list
   */
  removeFocusStocks(symbols: string[]): void {
    symbols.forEach(symbol => {
      this.focusStocks.delete(symbol);
      if (this.subscribedSymbols.includes(symbol)) {
        this.generalStocks.add(symbol);
      }
    });
    
    // Update connection pools
    this.updateConnectionPools();
    
    this.emit('focusStocksUpdated', { focusStocks: Array.from(this.focusStocks) });
  }

  /**
   * Get current focus stocks
   */
  getFocusStocks(): string[] {
    return Array.from(this.focusStocks);
  }

  /**
   * Register callback for incoming data
   */
  onData(callback: (data: DataPoint) => void): void {
    this.dataCallback = callback;
  }

  /**
   * Get current health status of the data source
   */
  getHealthStatus(): HealthStatus {
    return this.healthStatus;
  }

  /**
   * Get the name/identifier of this data source
   */
  getSourceName(): string {
    return this.config.name;
  }

  /**
   * Get current connection metrics
   */
  getConnectionMetrics(): ConnectionMetrics {
    const uptime = this.connectionStartTime 
      ? Date.now() - this.connectionStartTime.getTime() 
      : 0;
    
    return {
      ...this.metrics,
      uptime
    };
  }

  /**
   * Get current connection state
   */
  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  /**
   * Protected method to emit data points to registered callback with focus stock prioritization
   */
  protected emitDataPoint(dataPoint: DataPoint): void {
    this.metrics.dataPointsReceived++;
    this.metrics.recentDataPoints++;
    
    // Track focus vs general stock metrics
    if (this.focusStocks.has(dataPoint.symbol)) {
      this.metrics.focusStockDataPoints++;
      // Emit focus stock events with higher priority
      this.emit('focusStockData', dataPoint);
    } else {
      this.metrics.generalStockDataPoints++;
      this.emit('generalStockData', dataPoint);
    }
    
    if (this.dataCallback) {
      this.dataCallback(dataPoint);
    }
  }

  /**
   * Protected method to handle connection errors
   */
  protected handleConnectionError(error: Error): void {
    console.error(`Connection error in ${this.config.name}:`, error);
    
    if (this.connectionState === ConnectionState.CONNECTED) {
      this.connectionState = ConnectionState.FAILED;
      this.healthStatus = HealthStatus.UNHEALTHY;
      
      if (this.config.autoReconnect && this.reconnectAttempts < this.config.maxReconnectAttempts) {
        this.scheduleReconnection();
      }
    }
  }

  /**
   * Start health monitoring
   */
  private startHealthMonitoring(): void {
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
    }

    this.healthCheckTimer = setInterval(async () => {
      try {
        const isHealthy = await this.performHealthCheck();
        
        if (isHealthy) {
          if (this.healthStatus === HealthStatus.DEGRADED) {
            this.healthStatus = HealthStatus.HEALTHY;
          }
        } else {
          this.healthStatus = HealthStatus.DEGRADED;
          
          // If health check fails multiple times, consider reconnection
          if (this.config.autoReconnect) {
            this.scheduleReconnection();
          }
        }
      } catch (error) {
        this.healthStatus = HealthStatus.UNHEALTHY;
        this.handleConnectionError(error as Error);
      }
    }, this.config.healthCheckInterval);
  }

  /**
   * Schedule reconnection attempt
   */
  private scheduleReconnection(): void {
    if (this.reconnectTimer || this.reconnectAttempts >= this.config.maxReconnectAttempts) {
      return;
    }

    this.connectionState = ConnectionState.RECONNECTING;
    this.reconnectAttempts++;

    const delay = this.config.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = undefined;
      
      try {
        await this.connect();
      } catch (error) {
        console.error(`Reconnection attempt ${this.reconnectAttempts} failed:`, error);
        
        if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
          this.scheduleReconnection();
        } else {
          this.connectionState = ConnectionState.FAILED;
          this.healthStatus = HealthStatus.UNHEALTHY;
        }
      }
    }, delay);
  }

  /**
   * Categorize stocks into focus and general categories
   */
  private categorizeStocks(symbols: string[]): void {
    symbols.forEach(symbol => {
      if (this.focusStocks.has(symbol)) {
        // Already a focus stock
        return;
      } else if (this.config.focusStockConfig.symbols.includes(symbol)) {
        this.focusStocks.add(symbol);
      } else {
        this.generalStocks.add(symbol);
      }
    });
    
    this.updateConnectionPools();
  }

  /**
   * Update connection pools based on current stock categorization
   */
  private updateConnectionPools(): void {
    this.connectionPools.set(StockPriority.FOCUS, new Set(this.focusStocks));
    this.connectionPools.set(StockPriority.GENERAL, new Set(this.generalStocks));
  }

  /**
   * Connect using specific method with timeout
   */
  private async connectWithMethod(method: ConnectionMethod): Promise<void> {
    const connectionPromise = this.establishConnectionWithMethod(method);
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`${method} connection timeout`)), this.config.connectionTimeout);
    });

    await Promise.race([connectionPromise, timeoutPromise]);
  }

  /**
   * Establish connection using WebSocket
   */
  private async establishWebSocketConnection(): Promise<void> {
    if (!this.config.webSocketConfig?.url) {
      throw new Error('WebSocket configuration not provided');
    }

    return new Promise((resolve, reject) => {
      try {
        // Use global WebSocket if available (browser/Node.js with ws package)
        const WebSocketClass = (global as any).WebSocket;
        if (!WebSocketClass) {
          throw new Error('WebSocket not available');
        }
        
        this.webSocket = new WebSocketClass(this.config.webSocketConfig!.url);
        
        this.webSocket.onopen = () => {
          resolve();
        };
        
        this.webSocket.onerror = (error: any) => {
          reject(new Error('WebSocket connection failed'));
        };
        
        this.webSocket.onmessage = (event: any) => {
          try {
            const data = JSON.parse(event.data);
            this.handleWebSocketMessage(data);
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };
        
        this.webSocket.onclose = () => {
          this.handleConnectionError(new Error('WebSocket connection closed'));
        };
        
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Establish connection using Server-Sent Events
   */
  private async establishSSEConnection(): Promise<void> {
    if (!this.config.sseConfig?.url) {
      throw new Error('SSE configuration not provided');
    }

    return new Promise((resolve, reject) => {
      try {
        // Use global EventSource if available
        const EventSourceClass = (global as any).EventSource;
        if (!EventSourceClass) {
          throw new Error('EventSource not available');
        }
        
        this.sseConnection = new EventSourceClass(this.config.sseConfig!.url);
        
        this.sseConnection.onopen = () => {
          resolve();
        };
        
        this.sseConnection.onerror = (error: any) => {
          reject(new Error('SSE connection failed'));
        };
        
        this.sseConnection.onmessage = (event: any) => {
          try {
            const data = JSON.parse(event.data);
            this.handleSSEMessage(data);
          } catch (error) {
            console.error('Failed to parse SSE message:', error);
          }
        };
        
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Handle WebSocket messages
   */
  protected handleWebSocketMessage(data: any): void {
    // Default implementation - can be overridden by concrete classes
    if (data.symbol && data.type) {
      const dataPoint: DataPoint = {
        symbol: data.symbol,
        timestamp: new Date(data.timestamp || Date.now()),
        type: data.type,
        data: data.data,
        source: this.config.name,
        confidence: data.confidence || 0.8
      };
      this.emitDataPoint(dataPoint);
    }
  }

  /**
   * Handle SSE messages
   */
  protected handleSSEMessage(data: any): void {
    // Default implementation - can be overridden by concrete classes
    if (data.symbol && data.type) {
      const dataPoint: DataPoint = {
        symbol: data.symbol,
        timestamp: new Date(data.timestamp || Date.now()),
        type: data.type,
        data: data.data,
        source: this.config.name,
        confidence: data.confidence || 0.8
      };
      this.emitDataPoint(dataPoint);
    }
  }

  // Abstract methods that must be implemented by concrete data sources

  /**
   * Establish connection using the specified method
   * This method should be implemented by concrete data source classes
   */
  protected async establishConnectionWithMethod(method: ConnectionMethod): Promise<void> {
    switch (method) {
      case ConnectionMethod.WEBSOCKET:
        return this.establishWebSocketConnection();
      case ConnectionMethod.SSE:
        return this.establishSSEConnection();
      case ConnectionMethod.HTTP_POLLING:
        return this.establishConnection();
      default:
        throw new Error(`Unsupported connection method: ${method}`);
    }
  }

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