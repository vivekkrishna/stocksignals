"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TYPES = void 0;
// Dependency injection types and symbols
exports.TYPES = {
    // Core interfaces
    DataSource: Symbol.for('DataSource'),
    WebSocketServer: Symbol.for('WebSocketServer'),
    SignalService: Symbol.for('SignalService'),
    // Connection strategies
    ConnectionStrategy: Symbol.for('ConnectionStrategy'),
    WebSocketStrategy: Symbol.for('WebSocketStrategy'),
    SSEStrategy: Symbol.for('SSEStrategy'),
    HttpStrategy: Symbol.for('HttpStrategy'),
    // Factories
    DataSourceFactory: Symbol.for('DataSourceFactory'),
    // Configuration
    DataSourceConfig: Symbol.for('DataSourceConfig'),
    WebSocketServerConfig: Symbol.for('WebSocketServerConfig'),
    // Managers
    ConnectionManager: Symbol.for('ConnectionManager'),
    FocusStockManager: Symbol.for('FocusStockManager'),
    HealthMonitor: Symbol.for('HealthMonitor'),
    MetricsCollector: Symbol.for('MetricsCollector'),
    // Multi-source components
    SourceRegistry: Symbol.for('SourceRegistry'),
    MultiSourceStreamManager: Symbol.for('MultiSourceStreamManager'),
    ConfigurationLoader: Symbol.for('ConfigurationLoader'),
    DataSourceRegistrar: Symbol.for('DataSourceRegistrar'),
    // AWS Services
    CredentialsProvider: Symbol.for('CredentialsProvider'),
    SecretsService: Symbol.for('SecretsService'),
    OpenSearchService: Symbol.for('OpenSearchService'),
    BedrockService: Symbol.for('BedrockService'),
};
//# sourceMappingURL=types.js.map