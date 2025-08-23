"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.container = void 0;
exports.createContainer = createContainer;
exports.initializeMultiSourceSystem = initializeMultiSourceSystem;
const inversify_1 = require("inversify");
const types_1 = require("./types");
// Implementations
const DataSourceFactory_1 = require("../factories/DataSourceFactory");
const SignalService_1 = require("../services/SignalService");
const SourceRegistry_1 = require("../services/ingestion/SourceRegistry");
const MultiSourceStreamManager_1 = require("../services/ingestion/MultiSourceStreamManager");
const ConfigurationLoader_1 = require("../services/ingestion/ConfigurationLoader");
const DataSourceRegistrar_1 = require("../services/ingestion/DataSourceRegistrar");
// AWS Services
const CredentialsProvider_1 = require("../services/aws/CredentialsProvider");
const SecretsService_1 = require("../services/aws/SecretsService");
const OpenSearchService_1 = require("../services/aws/OpenSearchService");
const BedrockService_1 = require("../services/aws/BedrockService");
// Create and configure the DI container
function createContainer() {
    const container = new inversify_1.Container();
    // Bind configurations
    container.bind(types_1.TYPES.DataSourceConfig).toConstantValue({
        mode: process.env.SIGNAL_DATA_MODE || 'mock',
        mockDataInterval: parseInt(process.env.MOCK_DATA_INTERVAL || '4000'),
        enableEvents: process.env.ENABLE_EVENTS !== 'false',
        apiKey: process.env.BENZINGA_API_KEY,
        // focusStocks: process.env.FOCUS_STOCKS?.split(',') || ['AAPL', 'TSLA', 'NVDA']
    });
    container.bind(types_1.TYPES.WebSocketServerConfig).toConstantValue({
        port: parseInt(process.env.WS_PORT || '8080'),
        heartbeatInterval: parseInt(process.env.WS_HEARTBEAT_INTERVAL || '30000'),
        maxConnections: parseInt(process.env.WS_MAX_CONNECTIONS || '100'),
        enableCors: process.env.WS_ENABLE_CORS !== 'false',
        corsOrigins: process.env.WS_CORS_ORIGINS?.split(',') || ['http://localhost:3000']
    });
    // Bind factories
    container.bind(types_1.TYPES.DataSourceFactory).to(DataSourceFactory_1.DataSourceFactory).inSingletonScope();
    // Bind services
    container.bind(types_1.TYPES.SignalService).to(SignalService_1.SignalService).inSingletonScope();
    // Bind data sources (will be created by factory)
    container.bind(types_1.TYPES.DataSource).toDynamicValue((context) => {
        const factory = context.container.get(types_1.TYPES.DataSourceFactory);
        const config = context.container.get(types_1.TYPES.DataSourceConfig);
        return factory.createDataSource(config);
    }).inSingletonScope();
    // Bind WebSocket server (will be created by factory)
    container.bind(types_1.TYPES.WebSocketServer).toDynamicValue((context) => {
        const factory = context.container.get(types_1.TYPES.DataSourceFactory);
        const config = context.container.get(types_1.TYPES.WebSocketServerConfig);
        return factory.createWebSocketServer(config);
    }).inSingletonScope();
    // Bind multi-source components
    container.bind(types_1.TYPES.SourceRegistry).to(SourceRegistry_1.SourceRegistryImpl).inSingletonScope();
    container.bind(types_1.TYPES.MultiSourceStreamManager).to(MultiSourceStreamManager_1.MultiSourceStreamManagerImpl).inSingletonScope();
    container.bind(types_1.TYPES.ConfigurationLoader).to(ConfigurationLoader_1.ConfigurationLoader).inSingletonScope();
    container.bind(types_1.TYPES.DataSourceRegistrar).to(DataSourceRegistrar_1.DataSourceRegistrar).inSingletonScope();
    // Bind AWS services
    container.bind(types_1.TYPES.CredentialsProvider).to(CredentialsProvider_1.CredentialsProvider).inSingletonScope();
    container.bind(types_1.TYPES.SecretsService).to(SecretsService_1.SecretsService).inSingletonScope();
    container.bind(types_1.TYPES.OpenSearchService).to(OpenSearchService_1.OpenSearchService).inSingletonScope();
    container.bind(types_1.TYPES.BedrockService).to(BedrockService_1.BedrockService).inSingletonScope();
    return container;
}
/**
 * Initialize the multi-source system by registering all data source implementations
 */
async function initializeMultiSourceSystem(container) {
    console.log('🚀 Initializing multi-source system...');
    const registrar = container.get(types_1.TYPES.DataSourceRegistrar);
    await registrar.registerAllSources();
    console.log('✅ Multi-source system initialized');
}
// Export a default container instance
exports.container = createContainer();
//# sourceMappingURL=container.js.map