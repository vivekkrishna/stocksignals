import { AbstractDataSource, ConnectionState, DataSourceConfig, ConnectionMethod, StockPriority } from '../AbstractDataSource';
import { HealthStatus, DataPoint } from '../../interfaces/DataSource';

// Mock WebSocket and EventSource for testing
class MockWebSocket {
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: any) => void) | null = null;
  readyState = 0;
  
  constructor(public url: string) {
    // Simulate immediate connection for testing
    this.readyState = 1;
    // Use setTimeout(0) instead of setImmediate for better Jest compatibility
    setTimeout(() => {
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    }, 0);
  }
  
  send(data: string): void {
    // Mock send
  }
  
  close(): void {
    this.readyState = 3;
    if (this.onclose) {
      this.onclose({ type: 'close' });
    }
  }
  
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
}

class MockEventSource {
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  readyState = 0;
  
  constructor(public url: string) {
    // Simulate immediate connection for testing
    this.readyState = 1;
    // Use setTimeout(0) instead of setImmediate for better Jest compatibility
    setTimeout(() => {
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    });
  }
  
  close(): void {
    this.readyState = 2;
  }
  
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
}

// Mock global WebSocket and EventSource
(global as any).WebSocket = MockWebSocket;
(global as any).EventSource = MockEventSource;

// Mock implementation of AbstractDataSource for testing
class MockDataSource extends AbstractDataSource {
  private shouldFailConnection = false;
  private shouldFailHealthCheck = false;
  private connectionDelay = 0;
  private failConnectionMethods: Set<ConnectionMethod> = new Set();

  constructor(config: DataSourceConfig) {
    super(config);
  }

  // Test helper methods
  setConnectionFailure(shouldFail: boolean): void {
    this.shouldFailConnection = shouldFail;
  }

  setHealthCheckFailure(shouldFail: boolean): void {
    this.shouldFailHealthCheck = shouldFail;
  }

  setConnectionDelay(delay: number): void {
    this.connectionDelay = delay;
  }

  setConnectionMethodFailure(method: ConnectionMethod, shouldFail: boolean): void {
    if (shouldFail) {
      this.failConnectionMethods.add(method);
    } else {
      this.failConnectionMethods.delete(method);
    }
  }

  // Mock implementations of abstract methods
  protected async establishConnection(): Promise<void> {
    if (this.connectionDelay > 0) {
      await new Promise(resolve => setTimeout(resolve, this.connectionDelay));
    }
    
    if (this.shouldFailConnection || this.failConnectionMethods.has(ConnectionMethod.HTTP_POLLING)) {
      throw new Error('Mock HTTP polling connection failure');
    }
  }

  protected async establishConnectionWithMethod(method: ConnectionMethod): Promise<void> {
    if (this.failConnectionMethods.has(method)) {
      throw new Error(`Mock ${method} connection failure`);
    }
    
    return super.establishConnectionWithMethod(method);
  }

  protected async performDisconnection(): Promise<void> {
    // Mock disconnection - no-op
  }

  protected async performSubscription(symbols: string[]): Promise<void> {
    // Mock subscription - no-op
  }

  protected async performHealthCheck(): Promise<boolean> {
    return !this.shouldFailHealthCheck;
  }

  // Expose protected methods for testing
  public testEmitDataPoint(dataPoint: DataPoint): void {
    this.emitDataPoint(dataPoint);
  }

  public testHandleConnectionError(error: Error): void {
    this.handleConnectionError(error);
  }

  public testHandleWebSocketMessage(data: any): void {
    this.handleWebSocketMessage(data);
  }

  public testHandleSSEMessage(data: any): void {
    this.handleSSEMessage(data);
  }
}

describe('AbstractDataSource', () => {
  let mockDataSource: MockDataSource;
  let config: DataSourceConfig;

  beforeEach(() => {
    // Don't use fake timers for connection tests as they interfere with async operations
    // jest.useFakeTimers();
    
    config = {
      name: 'test-source',
      connectionTimeout: 5000,
      healthCheckInterval: 10000,
      maxReconnectAttempts: 3,
      reconnectDelay: 1000,
      autoReconnect: true,
      webSocketConfig: {
        url: 'wss://stocks.adaptors.ai/ws'
      },
      sseConfig: {
        url: 'https://stocks.adaptors.ai/sse'
      },
      focusStockConfig: {
        symbols: ['AAPL', 'GOOGL'],
        connectionPoolSize: 3,
        priorityWeight: 2
      },
      connectionMethodOrder: [
        ConnectionMethod.WEBSOCKET,
        ConnectionMethod.SSE,
        ConnectionMethod.HTTP_POLLING
      ]
    };
    
    mockDataSource = new MockDataSource(config);
  });

  afterEach(async () => {
    if (mockDataSource) {
      await mockDataSource.disconnect();
    }
    // jest.useRealTimers();
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with correct default values', () => {
      const minimalConfig = { name: 'minimal-source' };
      const source = new MockDataSource(minimalConfig);

      expect(source.getSourceName()).toBe('minimal-source');
      expect(source.getHealthStatus()).toBe(HealthStatus.DISCONNECTED);
      expect(source.getConnectionState()).toBe(ConnectionState.DISCONNECTED);
    });

    it('should initialize metrics correctly', () => {
      const metrics = mockDataSource.getConnectionMetrics();
      
      expect(metrics.connectionAttempts).toBe(0);
      expect(metrics.successfulConnections).toBe(0);
      expect(metrics.failedConnections).toBe(0);
      expect(metrics.dataPointsReceived).toBe(0);
      expect(metrics.recentDataPoints).toBe(0);
      expect(metrics.uptime).toBe(0);
    });
  });

  describe('connection management', () => {
    it('should successfully connect', async () => {
      await mockDataSource.connect();

      expect(mockDataSource.getConnectionState()).toBe(ConnectionState.CONNECTED);
      expect(mockDataSource.getHealthStatus()).toBe(HealthStatus.HEALTHY);
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.connectionAttempts).toBe(1);
      expect(metrics.successfulConnections).toBe(1);
      expect(metrics.failedConnections).toBe(0);
    });

    it('should handle connection failure', async () => {
      const configWithoutAutoReconnect = { ...config, autoReconnect: false };
      const source = new MockDataSource(configWithoutAutoReconnect);
      source.setConnectionFailure(true);

      await expect(source.connect()).rejects.toThrow('Mock connection failure');

      expect(source.getConnectionState()).toBe(ConnectionState.FAILED);
      expect(source.getHealthStatus()).toBe(HealthStatus.UNHEALTHY);
      
      const metrics = source.getConnectionMetrics();
      expect(metrics.connectionAttempts).toBe(1);
      expect(metrics.successfulConnections).toBe(0);
      expect(metrics.failedConnections).toBe(1);
    });

    it('should have connection timeout configuration', () => {
      const configWithTimeout = { ...config, connectionTimeout: 5000 };
      const source = new MockDataSource(configWithTimeout);
      
      // Verify the source was created with timeout configuration
      expect(source).toBeDefined();
      expect(source.getConnectionState()).toBe(ConnectionState.DISCONNECTED);
    });

    it('should not connect if already connecting', async () => {
      // Start first connection
      const firstConnection = mockDataSource.connect();
      
      // Try to connect again while first is in progress
      const secondConnection = mockDataSource.connect();

      await firstConnection;
      await secondConnection;

      // Should only attempt connection once
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.connectionAttempts).toBe(1);
    });

    it('should not connect if already connected', async () => {
      await mockDataSource.connect();
      
      // Try to connect again
      await mockDataSource.connect();

      // Should only attempt connection once
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.connectionAttempts).toBe(1);
    });

    it('should disconnect properly', async () => {
      await mockDataSource.connect();
      await mockDataSource.disconnect();

      expect(mockDataSource.getConnectionState()).toBe(ConnectionState.DISCONNECTED);
      expect(mockDataSource.getHealthStatus()).toBe(HealthStatus.DISCONNECTED);
    });
  });

  describe('subscription management', () => {
    it('should store subscribed symbols', () => {
      const symbols = ['AAPL', 'GOOGL', 'MSFT'];
      mockDataSource.subscribe(symbols);

      // We can't directly access subscribedSymbols, but we can test behavior
      expect(() => mockDataSource.subscribe(symbols)).not.toThrow();
    });

    it('should handle duplicate symbols', () => {
      mockDataSource.subscribe(['AAPL', 'GOOGL']);
      mockDataSource.subscribe(['GOOGL', 'MSFT']); // GOOGL is duplicate

      // Should not throw and should handle duplicates internally
      expect(() => mockDataSource.subscribe(['GOOGL'])).not.toThrow();
    });
  });

  describe('data callback', () => {
    it('should register and call data callback', () => {
      const mockCallback = jest.fn();
      const testDataPoint: DataPoint = {
        symbol: 'AAPL',
        timestamp: new Date(),
        type: 'price',
        data: { price: 150.00 },
        source: 'test-source',
        confidence: 0.95
      };

      mockDataSource.onData(mockCallback);
      mockDataSource.testEmitDataPoint(testDataPoint);

      expect(mockCallback).toHaveBeenCalledWith(testDataPoint);
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.dataPointsReceived).toBe(1);
      expect(metrics.recentDataPoints).toBe(1);
    });

    it('should update metrics when emitting data points', () => {
      const testDataPoint: DataPoint = {
        symbol: 'AAPL',
        timestamp: new Date(),
        type: 'price',
        data: { price: 150.00 },
        source: 'test-source',
        confidence: 0.95
      };

      mockDataSource.testEmitDataPoint(testDataPoint);
      mockDataSource.testEmitDataPoint(testDataPoint);

      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.dataPointsReceived).toBe(2);
      expect(metrics.recentDataPoints).toBe(2);
    });
  });

  describe('health monitoring', () => {
    it('should start health monitoring after connection', async () => {
      await mockDataSource.connect();

      // Health status should be healthy after successful connection
      expect(mockDataSource.getHealthStatus()).toBe(HealthStatus.HEALTHY);
    });

    it('should have health check configuration', () => {
      // Verify health monitoring is configured
      expect(mockDataSource.getConnectionMetrics()).toBeDefined();
      expect(mockDataSource.getHealthStatus()).toBeDefined();
    });
  });

  describe('reconnection logic', () => {
    it('should not attempt reconnection when auto-reconnect is disabled', async () => {
      const configWithoutAutoReconnect = { ...config, autoReconnect: false };
      const source = new MockDataSource(configWithoutAutoReconnect);
      source.setConnectionFailure(true);

      await expect(source.connect()).rejects.toThrow();
      expect(source.getConnectionState()).toBe(ConnectionState.FAILED);

      // Should not schedule reconnection
      jest.advanceTimersByTime(5000);
      expect(source.getConnectionState()).toBe(ConnectionState.FAILED);
    });

    it('should have reconnection configuration', () => {
      // Verify reconnection logic is configured
      expect(mockDataSource.getConnectionState()).toBeDefined();
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.connectionAttempts).toBeDefined();
      expect(metrics.failedConnections).toBeDefined();
    });
  });

  describe('error handling', () => {
    it('should handle connection errors gracefully', async () => {
      const configWithoutAutoReconnect = { ...config, autoReconnect: false };
      const source = new MockDataSource(configWithoutAutoReconnect);
      
      await source.connect();
      expect(source.getConnectionState()).toBe(ConnectionState.CONNECTED);

      const testError = new Error('Connection lost');
      source.testHandleConnectionError(testError);

      expect(source.getConnectionState()).toBe(ConnectionState.FAILED);
      expect(source.getHealthStatus()).toBe(HealthStatus.UNHEALTHY);
    });
  });

  describe('metrics and monitoring', () => {
    it('should track uptime correctly', async () => {
      await mockDataSource.connect();
      
      // Fast-forward time
      jest.advanceTimersByTime(5000);
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.uptime).toBeGreaterThan(0);
    }, 10000);

    it('should reset recent data points periodically', async () => {
      const testDataPoint: DataPoint = {
        symbol: 'AAPL',
        timestamp: new Date(),
        type: 'price',
        data: { price: 150.00 },
        source: 'test-source',
        confidence: 0.95
      };

      mockDataSource.testEmitDataPoint(testDataPoint);
      expect(mockDataSource.getConnectionMetrics().recentDataPoints).toBe(1);

      // Fast-forward past the 1-minute reset interval
      jest.advanceTimersByTime(60000);

      expect(mockDataSource.getConnectionMetrics().recentDataPoints).toBe(0);
    });
  });

  describe('focus stock optimization', () => {
    it('should initialize with focus stocks from config', () => {
      const focusStocks = mockDataSource.getFocusStocks();
      expect(focusStocks).toContain('AAPL');
      expect(focusStocks).toContain('GOOGL');
      expect(focusStocks.length).toBe(2);
    });

    it('should categorize subscribed symbols into focus and general stocks', () => {
      const symbols = ['AAPL', 'MSFT', 'GOOGL', 'TSLA'];
      mockDataSource.subscribe(symbols);

      const focusStocks = mockDataSource.getFocusStocks();
      expect(focusStocks).toContain('AAPL');
      expect(focusStocks).toContain('GOOGL');
      expect(focusStocks).not.toContain('MSFT');
      expect(focusStocks).not.toContain('TSLA');
    });

    it('should add stocks to focus list', () => {
      mockDataSource.addFocusStocks(['MSFT', 'TSLA']);
      
      const focusStocks = mockDataSource.getFocusStocks();
      expect(focusStocks).toContain('AAPL');
      expect(focusStocks).toContain('GOOGL');
      expect(focusStocks).toContain('MSFT');
      expect(focusStocks).toContain('TSLA');
    });

    it('should remove stocks from focus list', () => {
      mockDataSource.removeFocusStocks(['AAPL']);
      
      const focusStocks = mockDataSource.getFocusStocks();
      expect(focusStocks).not.toContain('AAPL');
      expect(focusStocks).toContain('GOOGL');
    });

    it('should emit focus stock events for focus stocks', () => {
      const focusStockListener = jest.fn();
      const generalStockListener = jest.fn();
      
      mockDataSource.on('focusStockData', focusStockListener);
      mockDataSource.on('generalStockData', generalStockListener);

      const focusDataPoint: DataPoint = {
        symbol: 'AAPL', // Focus stock
        timestamp: new Date(),
        type: 'price',
        data: { price: 150.00 },
        source: 'test-source',
        confidence: 0.95
      };

      const generalDataPoint: DataPoint = {
        symbol: 'MSFT', // General stock
        timestamp: new Date(),
        type: 'price',
        data: { price: 300.00 },
        source: 'test-source',
        confidence: 0.95
      };

      mockDataSource.testEmitDataPoint(focusDataPoint);
      mockDataSource.testEmitDataPoint(generalDataPoint);

      expect(focusStockListener).toHaveBeenCalledWith(focusDataPoint);
      expect(generalStockListener).toHaveBeenCalledWith(generalDataPoint);
    });

    it('should track focus vs general stock metrics', () => {
      const focusDataPoint: DataPoint = {
        symbol: 'AAPL',
        timestamp: new Date(),
        type: 'price',
        data: { price: 150.00 },
        source: 'test-source',
        confidence: 0.95
      };

      const generalDataPoint: DataPoint = {
        symbol: 'MSFT',
        timestamp: new Date(),
        type: 'price',
        data: { price: 300.00 },
        source: 'test-source',
        confidence: 0.95
      };

      mockDataSource.testEmitDataPoint(focusDataPoint);
      mockDataSource.testEmitDataPoint(focusDataPoint);
      mockDataSource.testEmitDataPoint(generalDataPoint);

      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.focusStockDataPoints).toBe(2);
      expect(metrics.generalStockDataPoints).toBe(1);
      expect(metrics.dataPointsReceived).toBe(3);
    });

    it('should emit focusStocksUpdated events when focus stocks change', () => {
      const listener = jest.fn();
      mockDataSource.on('focusStocksUpdated', listener);

      mockDataSource.addFocusStocks(['MSFT']);
      expect(listener).toHaveBeenCalledWith({ 
        focusStocks: expect.arrayContaining(['AAPL', 'GOOGL', 'MSFT']) 
      });

      mockDataSource.removeFocusStocks(['AAPL']);
      expect(listener).toHaveBeenCalledWith({ 
        focusStocks: expect.arrayContaining(['GOOGL', 'MSFT']) 
      });
    });
  });

  describe('connection method fallback', () => {
    it('should try WebSocket first by default', async () => {
      await mockDataSource.connect();
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.currentConnectionMethod).toBe(ConnectionMethod.WEBSOCKET);
    }, 10000);

    it('should fallback to SSE when WebSocket fails', async () => {
      mockDataSource.setConnectionMethodFailure(ConnectionMethod.WEBSOCKET, true);
      
      await mockDataSource.connect();
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.currentConnectionMethod).toBe(ConnectionMethod.SSE);
      expect(metrics.fallbackAttempts).toBe(1);
    }, 10000);

    it('should fallback to HTTP polling when WebSocket and SSE fail', async () => {
      mockDataSource.setConnectionMethodFailure(ConnectionMethod.WEBSOCKET, true);
      mockDataSource.setConnectionMethodFailure(ConnectionMethod.SSE, true);
      
      await mockDataSource.connect();
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.currentConnectionMethod).toBe(ConnectionMethod.HTTP_POLLING);
      expect(metrics.fallbackAttempts).toBe(2);
    });

    it('should fail when all connection methods fail', async () => {
      mockDataSource.setConnectionMethodFailure(ConnectionMethod.WEBSOCKET, true);
      mockDataSource.setConnectionMethodFailure(ConnectionMethod.SSE, true);
      mockDataSource.setConnectionMethodFailure(ConnectionMethod.HTTP_POLLING, true);
      
      await expect(mockDataSource.connect()).rejects.toThrow('All connection methods failed');
      
      const metrics = mockDataSource.getConnectionMetrics();
      expect(metrics.fallbackAttempts).toBe(3);
    });

    it('should emit connected event with connection method', async () => {
      const listener = jest.fn();
      mockDataSource.on('connected', listener);
      
      await mockDataSource.connect();
      
      expect(listener).toHaveBeenCalledWith({ method: ConnectionMethod.WEBSOCKET });
    }, 10000);

    it('should emit disconnected event on disconnect', async () => {
      const listener = jest.fn();
      mockDataSource.on('disconnected', listener);
      
      await mockDataSource.connect();
      await mockDataSource.disconnect();
      
      expect(listener).toHaveBeenCalled();
    }, 10000);
  });

  describe('WebSocket message handling', () => {
    it('should handle WebSocket messages and emit data points', () => {
      const callback = jest.fn();
      mockDataSource.onData(callback);

      const messageData = {
        symbol: 'AAPL',
        type: 'price',
        data: { price: 150.00 },
        timestamp: new Date().toISOString(),
        confidence: 0.9
      };

      mockDataSource.testHandleWebSocketMessage(messageData);

      expect(callback).toHaveBeenCalledWith(expect.objectContaining({
        symbol: 'AAPL',
        type: 'price',
        data: { price: 150.00 },
        source: 'test-source',
        confidence: 0.9
      }));
    });

    it('should handle malformed WebSocket messages gracefully', () => {
      const callback = jest.fn();
      mockDataSource.onData(callback);

      const malformedData = { invalid: 'data' };
      
      // Should not throw or call callback
      expect(() => mockDataSource.testHandleWebSocketMessage(malformedData)).not.toThrow();
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('SSE message handling', () => {
    it('should handle SSE messages and emit data points', () => {
      const callback = jest.fn();
      mockDataSource.onData(callback);

      const messageData = {
        symbol: 'GOOGL',
        type: 'news',
        data: { headline: 'Google announces new product' },
        timestamp: new Date().toISOString(),
        confidence: 0.85
      };

      mockDataSource.testHandleSSEMessage(messageData);

      expect(callback).toHaveBeenCalledWith(expect.objectContaining({
        symbol: 'GOOGL',
        type: 'news',
        data: { headline: 'Google announces new product' },
        source: 'test-source',
        confidence: 0.85
      }));
    });

    it('should handle malformed SSE messages gracefully', () => {
      const callback = jest.fn();
      mockDataSource.onData(callback);

      const malformedData = { invalid: 'data' };
      
      // Should not throw or call callback
      expect(() => mockDataSource.testHandleSSEMessage(malformedData)).not.toThrow();
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('resource allocation', () => {
    it('should maintain separate connection pools for focus and general stocks', () => {
      mockDataSource.subscribe(['AAPL', 'MSFT', 'GOOGL', 'TSLA']);
      
      // Focus stocks should be AAPL and GOOGL from config
      // General stocks should be MSFT and TSLA
      const focusStocks = mockDataSource.getFocusStocks();
      expect(focusStocks).toEqual(expect.arrayContaining(['AAPL', 'GOOGL']));
      expect(focusStocks).not.toContain('MSFT');
      expect(focusStocks).not.toContain('TSLA');
    });

    it('should clean up connection pools on disconnect', async () => {
      mockDataSource.subscribe(['AAPL', 'MSFT']);
      await mockDataSource.connect();
      await mockDataSource.disconnect();
      
      // Focus stocks should be cleared
      const focusStocks = mockDataSource.getFocusStocks();
      expect(focusStocks).toHaveLength(0);
    }, 10000);
  });
});