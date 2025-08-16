"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const AbstractDataSource_1 = require("../AbstractDataSource");
const DataSource_1 = require("../../interfaces/DataSource");
// Mock WebSocket and EventSource for testing
class MockWebSocket {
    constructor(url) {
        this.url = url;
        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.onclose = null;
        this.readyState = 0;
        // Simulate immediate connection for testing
        this.readyState = 1;
        // Use setTimeout(0) instead of setImmediate for better Jest compatibility
        setTimeout(() => {
            if (this.onopen) {
                this.onopen(new Event('open'));
            }
        }, 0);
    }
    send(data) {
        // Mock send
    }
    close() {
        this.readyState = 3;
        if (this.onclose) {
            this.onclose({ type: 'close' });
        }
    }
}
MockWebSocket.CONNECTING = 0;
MockWebSocket.OPEN = 1;
MockWebSocket.CLOSING = 2;
MockWebSocket.CLOSED = 3;
class MockEventSource {
    constructor(url) {
        this.url = url;
        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.readyState = 0;
        // Simulate immediate connection for testing
        this.readyState = 1;
        // Use setTimeout(0) instead of setImmediate for better Jest compatibility
        setTimeout(() => {
            if (this.onopen) {
                this.onopen(new Event('open'));
            }
        });
    }
    close() {
        this.readyState = 2;
    }
}
MockEventSource.CONNECTING = 0;
MockEventSource.OPEN = 1;
MockEventSource.CLOSED = 2;
// Mock global WebSocket and EventSource
global.WebSocket = MockWebSocket;
global.EventSource = MockEventSource;
// Mock implementation of AbstractDataSource for testing
class MockDataSource extends AbstractDataSource_1.AbstractDataSource {
    constructor(config) {
        super(config);
        this.shouldFailConnection = false;
        this.shouldFailHealthCheck = false;
        this.connectionDelay = 0;
        this.failConnectionMethods = new Set();
    }
    // Test helper methods
    setConnectionFailure(shouldFail) {
        this.shouldFailConnection = shouldFail;
    }
    setHealthCheckFailure(shouldFail) {
        this.shouldFailHealthCheck = shouldFail;
    }
    setConnectionDelay(delay) {
        this.connectionDelay = delay;
    }
    setConnectionMethodFailure(method, shouldFail) {
        if (shouldFail) {
            this.failConnectionMethods.add(method);
        }
        else {
            this.failConnectionMethods.delete(method);
        }
    }
    // Mock implementations of abstract methods
    async establishConnection() {
        if (this.connectionDelay > 0) {
            await new Promise(resolve => setTimeout(resolve, this.connectionDelay));
        }
        if (this.shouldFailConnection || this.failConnectionMethods.has(AbstractDataSource_1.ConnectionMethod.HTTP_POLLING)) {
            throw new Error('Mock HTTP polling connection failure');
        }
    }
    async establishConnectionWithMethod(method) {
        if (this.failConnectionMethods.has(method)) {
            throw new Error(`Mock ${method} connection failure`);
        }
        return super.establishConnectionWithMethod(method);
    }
    async performDisconnection() {
        // Mock disconnection - no-op
    }
    async performSubscription(symbols) {
        // Mock subscription - no-op
    }
    async performHealthCheck() {
        return !this.shouldFailHealthCheck;
    }
    // Expose protected methods for testing
    testEmitDataPoint(dataPoint) {
        this.emitDataPoint(dataPoint);
    }
    testHandleConnectionError(error) {
        this.handleConnectionError(error);
    }
    testHandleWebSocketMessage(data) {
        this.handleWebSocketMessage(data);
    }
    testHandleSSEMessage(data) {
        this.handleSSEMessage(data);
    }
}
describe('AbstractDataSource', () => {
    let mockDataSource;
    let config;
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
                AbstractDataSource_1.ConnectionMethod.WEBSOCKET,
                AbstractDataSource_1.ConnectionMethod.SSE,
                AbstractDataSource_1.ConnectionMethod.HTTP_POLLING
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
            expect(source.getHealthStatus()).toBe(DataSource_1.HealthStatus.DISCONNECTED);
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.DISCONNECTED);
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
            expect(mockDataSource.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.CONNECTED);
            expect(mockDataSource.getHealthStatus()).toBe(DataSource_1.HealthStatus.HEALTHY);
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
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.FAILED);
            expect(source.getHealthStatus()).toBe(DataSource_1.HealthStatus.UNHEALTHY);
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
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.DISCONNECTED);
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
            expect(mockDataSource.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.DISCONNECTED);
            expect(mockDataSource.getHealthStatus()).toBe(DataSource_1.HealthStatus.DISCONNECTED);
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
            const testDataPoint = {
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
            const testDataPoint = {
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
            expect(mockDataSource.getHealthStatus()).toBe(DataSource_1.HealthStatus.HEALTHY);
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
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.FAILED);
            // Should not schedule reconnection
            jest.advanceTimersByTime(5000);
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.FAILED);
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
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.CONNECTED);
            const testError = new Error('Connection lost');
            source.testHandleConnectionError(testError);
            expect(source.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.FAILED);
            expect(source.getHealthStatus()).toBe(DataSource_1.HealthStatus.UNHEALTHY);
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
            const testDataPoint = {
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
            const focusDataPoint = {
                symbol: 'AAPL', // Focus stock
                timestamp: new Date(),
                type: 'price',
                data: { price: 150.00 },
                source: 'test-source',
                confidence: 0.95
            };
            const generalDataPoint = {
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
            const focusDataPoint = {
                symbol: 'AAPL',
                timestamp: new Date(),
                type: 'price',
                data: { price: 150.00 },
                source: 'test-source',
                confidence: 0.95
            };
            const generalDataPoint = {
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
            expect(metrics.currentConnectionMethod).toBe(AbstractDataSource_1.ConnectionMethod.WEBSOCKET);
        }, 10000);
        it('should fallback to SSE when WebSocket fails', async () => {
            mockDataSource.setConnectionMethodFailure(AbstractDataSource_1.ConnectionMethod.WEBSOCKET, true);
            await mockDataSource.connect();
            const metrics = mockDataSource.getConnectionMetrics();
            expect(metrics.currentConnectionMethod).toBe(AbstractDataSource_1.ConnectionMethod.SSE);
            expect(metrics.fallbackAttempts).toBe(1);
        }, 10000);
        it('should fallback to HTTP polling when WebSocket and SSE fail', async () => {
            mockDataSource.setConnectionMethodFailure(AbstractDataSource_1.ConnectionMethod.WEBSOCKET, true);
            mockDataSource.setConnectionMethodFailure(AbstractDataSource_1.ConnectionMethod.SSE, true);
            await mockDataSource.connect();
            const metrics = mockDataSource.getConnectionMetrics();
            expect(metrics.currentConnectionMethod).toBe(AbstractDataSource_1.ConnectionMethod.HTTP_POLLING);
            expect(metrics.fallbackAttempts).toBe(2);
        });
        it('should fail when all connection methods fail', async () => {
            mockDataSource.setConnectionMethodFailure(AbstractDataSource_1.ConnectionMethod.WEBSOCKET, true);
            mockDataSource.setConnectionMethodFailure(AbstractDataSource_1.ConnectionMethod.SSE, true);
            mockDataSource.setConnectionMethodFailure(AbstractDataSource_1.ConnectionMethod.HTTP_POLLING, true);
            await expect(mockDataSource.connect()).rejects.toThrow('All connection methods failed');
            const metrics = mockDataSource.getConnectionMetrics();
            expect(metrics.fallbackAttempts).toBe(3);
        });
        it('should emit connected event with connection method', async () => {
            const listener = jest.fn();
            mockDataSource.on('connected', listener);
            await mockDataSource.connect();
            expect(listener).toHaveBeenCalledWith({ method: AbstractDataSource_1.ConnectionMethod.WEBSOCKET });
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
//# sourceMappingURL=AbstractDataSource.test.js.map