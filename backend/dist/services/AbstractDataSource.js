"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AbstractDataSource = exports.StockPriority = exports.ConnectionMethod = exports.ConnectionState = void 0;
const DataSource_1 = require("../interfaces/DataSource");
const HttpClient_1 = require("./HttpClient");
const events_1 = require("events");
/**
 * Connection state enumeration
 */
var ConnectionState;
(function (ConnectionState) {
    ConnectionState["DISCONNECTED"] = "disconnected";
    ConnectionState["CONNECTING"] = "connecting";
    ConnectionState["CONNECTED"] = "connected";
    ConnectionState["RECONNECTING"] = "reconnecting";
    ConnectionState["FAILED"] = "failed";
})(ConnectionState || (exports.ConnectionState = ConnectionState = {}));
/**
 * Connection method enumeration for fallback chain
 */
var ConnectionMethod;
(function (ConnectionMethod) {
    ConnectionMethod["WEBSOCKET"] = "websocket";
    ConnectionMethod["SSE"] = "sse";
    ConnectionMethod["HTTP_POLLING"] = "http_polling";
})(ConnectionMethod || (exports.ConnectionMethod = ConnectionMethod = {}));
/**
 * Stock priority level for resource allocation
 */
var StockPriority;
(function (StockPriority) {
    StockPriority["FOCUS"] = "focus";
    StockPriority["GENERAL"] = "general"; // All other stocks
})(StockPriority || (exports.StockPriority = StockPriority = {}));
/**
 * Abstract base class for all data sources providing common connection management,
 * health monitoring, retry logic, and focus stock optimization
 */
class AbstractDataSource extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.connectionState = ConnectionState.DISCONNECTED;
        this.healthStatus = DataSource_1.HealthStatus.DISCONNECTED;
        this.subscribedSymbols = [];
        this.focusStocks = new Set();
        this.generalStocks = new Set();
        this.reconnectAttempts = 0;
        this.currentConnectionMethod = ConnectionMethod.HTTP_POLLING;
        this.connectionPools = new Map();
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
        this.httpClient = new HttpClient_1.HttpClient(this.config.httpConfig);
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
    async connect() {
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
                this.healthStatus = DataSource_1.HealthStatus.HEALTHY;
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
            }
            catch (error) {
                console.warn(`Connection method ${method} failed:`, error);
                this.metrics.fallbackAttempts++;
                // Continue to next method in fallback chain
                continue;
            }
        }
        // All connection methods failed
        this.connectionState = ConnectionState.FAILED;
        this.healthStatus = DataSource_1.HealthStatus.UNHEALTHY;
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
    async disconnect() {
        this.connectionState = ConnectionState.DISCONNECTED;
        this.healthStatus = DataSource_1.HealthStatus.DISCONNECTED;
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
    subscribe(symbols) {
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
    addFocusStocks(symbols) {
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
    removeFocusStocks(symbols) {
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
    getFocusStocks() {
        return Array.from(this.focusStocks);
    }
    /**
     * Register callback for incoming data
     */
    onData(callback) {
        this.dataCallback = callback;
    }
    /**
     * Get current health status of the data source
     */
    getHealthStatus() {
        return this.healthStatus;
    }
    /**
     * Get the name/identifier of this data source
     */
    getSourceName() {
        return this.config.name;
    }
    /**
     * Get current connection metrics
     */
    getConnectionMetrics() {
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
    getConnectionState() {
        return this.connectionState;
    }
    /**
     * Protected method to emit data points to registered callback with focus stock prioritization
     */
    emitDataPoint(dataPoint) {
        this.metrics.dataPointsReceived++;
        this.metrics.recentDataPoints++;
        // Track focus vs general stock metrics
        if (this.focusStocks.has(dataPoint.symbol)) {
            this.metrics.focusStockDataPoints++;
            // Emit focus stock events with higher priority
            this.emit('focusStockData', dataPoint);
        }
        else {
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
    handleConnectionError(error) {
        console.error(`Connection error in ${this.config.name}:`, error);
        if (this.connectionState === ConnectionState.CONNECTED) {
            this.connectionState = ConnectionState.FAILED;
            this.healthStatus = DataSource_1.HealthStatus.UNHEALTHY;
            if (this.config.autoReconnect && this.reconnectAttempts < this.config.maxReconnectAttempts) {
                this.scheduleReconnection();
            }
        }
    }
    /**
     * Start health monitoring
     */
    startHealthMonitoring() {
        if (this.healthCheckTimer) {
            clearInterval(this.healthCheckTimer);
        }
        this.healthCheckTimer = setInterval(async () => {
            try {
                const isHealthy = await this.performHealthCheck();
                if (isHealthy) {
                    if (this.healthStatus === DataSource_1.HealthStatus.DEGRADED) {
                        this.healthStatus = DataSource_1.HealthStatus.HEALTHY;
                    }
                }
                else {
                    this.healthStatus = DataSource_1.HealthStatus.DEGRADED;
                    // If health check fails multiple times, consider reconnection
                    if (this.config.autoReconnect) {
                        this.scheduleReconnection();
                    }
                }
            }
            catch (error) {
                this.healthStatus = DataSource_1.HealthStatus.UNHEALTHY;
                this.handleConnectionError(error);
            }
        }, this.config.healthCheckInterval);
    }
    /**
     * Schedule reconnection attempt
     */
    scheduleReconnection() {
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
            }
            catch (error) {
                console.error(`Reconnection attempt ${this.reconnectAttempts} failed:`, error);
                if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
                    this.scheduleReconnection();
                }
                else {
                    this.connectionState = ConnectionState.FAILED;
                    this.healthStatus = DataSource_1.HealthStatus.UNHEALTHY;
                }
            }
        }, delay);
    }
    /**
     * Categorize stocks into focus and general categories
     */
    categorizeStocks(symbols) {
        symbols.forEach(symbol => {
            if (this.focusStocks.has(symbol)) {
                // Already a focus stock
                return;
            }
            else if (this.config.focusStockConfig.symbols.includes(symbol)) {
                this.focusStocks.add(symbol);
            }
            else {
                this.generalStocks.add(symbol);
            }
        });
        this.updateConnectionPools();
    }
    /**
     * Update connection pools based on current stock categorization
     */
    updateConnectionPools() {
        this.connectionPools.set(StockPriority.FOCUS, new Set(this.focusStocks));
        this.connectionPools.set(StockPriority.GENERAL, new Set(this.generalStocks));
    }
    /**
     * Connect using specific method with timeout
     */
    async connectWithMethod(method) {
        const connectionPromise = this.establishConnectionWithMethod(method);
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error(`${method} connection timeout`)), this.config.connectionTimeout);
        });
        await Promise.race([connectionPromise, timeoutPromise]);
    }
    /**
     * Establish connection using WebSocket
     */
    async establishWebSocketConnection() {
        if (!this.config.webSocketConfig?.url) {
            throw new Error('WebSocket configuration not provided');
        }
        return new Promise((resolve, reject) => {
            try {
                // Use global WebSocket if available (browser/Node.js with ws package)
                const WebSocketClass = global.WebSocket;
                if (!WebSocketClass) {
                    throw new Error('WebSocket not available');
                }
                this.webSocket = new WebSocketClass(this.config.webSocketConfig.url);
                this.webSocket.onopen = () => {
                    resolve();
                };
                this.webSocket.onerror = (error) => {
                    reject(new Error('WebSocket connection failed'));
                };
                this.webSocket.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        this.handleWebSocketMessage(data);
                    }
                    catch (error) {
                        console.error('Failed to parse WebSocket message:', error);
                    }
                };
                this.webSocket.onclose = () => {
                    this.handleConnectionError(new Error('WebSocket connection closed'));
                };
            }
            catch (error) {
                reject(error);
            }
        });
    }
    /**
     * Establish connection using Server-Sent Events
     */
    async establishSSEConnection() {
        if (!this.config.sseConfig?.url) {
            throw new Error('SSE configuration not provided');
        }
        return new Promise((resolve, reject) => {
            try {
                // Use global EventSource if available
                const EventSourceClass = global.EventSource;
                if (!EventSourceClass) {
                    throw new Error('EventSource not available');
                }
                this.sseConnection = new EventSourceClass(this.config.sseConfig.url);
                this.sseConnection.onopen = () => {
                    resolve();
                };
                this.sseConnection.onerror = (error) => {
                    reject(new Error('SSE connection failed'));
                };
                this.sseConnection.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        this.handleSSEMessage(data);
                    }
                    catch (error) {
                        console.error('Failed to parse SSE message:', error);
                    }
                };
            }
            catch (error) {
                reject(error);
            }
        });
    }
    /**
     * Handle WebSocket messages
     */
    handleWebSocketMessage(data) {
        // Default implementation - can be overridden by concrete classes
        if (data.symbol && data.type) {
            const dataPoint = {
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
    handleSSEMessage(data) {
        // Default implementation - can be overridden by concrete classes
        if (data.symbol && data.type) {
            const dataPoint = {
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
    async establishConnectionWithMethod(method) {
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
}
exports.AbstractDataSource = AbstractDataSource;
//# sourceMappingURL=AbstractDataSource.js.map