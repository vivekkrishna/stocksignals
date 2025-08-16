"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataSourceFactory = void 0;
const MockSignalDataSource_1 = require("./data-sources/MockSignalDataSource");
const BenzingaSignalDataSource_1 = require("./data-sources/BenzingaSignalDataSource");
class DataSourceFactory {
    /**
     * Create a data source based on configuration
     */
    static createSignalDataSource(config) {
        switch (config.mode) {
            case 'mock':
                console.log('📊 Using Mock Data Source for development/testing');
                return new MockSignalDataSource_1.MockSignalDataSource(config);
            case 'real':
                console.log('📊 Using Real Data Source (Benzinga)');
                return new BenzingaSignalDataSource_1.BenzingaSignalDataSource(config);
            default:
                throw new Error(`Unknown data source mode: ${config.mode}`);
        }
    }
    /**
     * Create configuration from environment variables
     */
    static createConfigFromEnv() {
        const mode = (process.env.REACT_APP_DATA_SOURCE_MODE || 'mock');
        return {
            mode,
            apiKey: process.env.REACT_APP_BENZINGA_API_KEY,
            wsUrl: process.env.REACT_APP_BENZINGA_WS_URL,
            mockDataInterval: parseInt(process.env.REACT_APP_MOCK_INTERVAL || '4000'),
            enableEvents: process.env.REACT_APP_ENABLE_EVENTS !== 'false'
        };
    }
    /**
     * Create configuration for demo mode
     */
    static createDemoConfig() {
        return {
            mode: 'mock',
            mockDataInterval: 3000, // Faster for demos
            enableEvents: true
        };
    }
    /**
     * Create configuration for production mode
     */
    static createProductionConfig(apiKey) {
        return {
            mode: 'real',
            apiKey,
            wsUrl: 'wss://api.benzinga.com/v1/signals',
            enableEvents: true
        };
    }
    /**
     * Create configuration for testing
     */
    static createTestConfig() {
        return {
            mode: 'mock',
            mockDataInterval: 100, // Very fast for tests
            enableEvents: false // Disable events for simpler tests
        };
    }
}
exports.DataSourceFactory = DataSourceFactory;
//# sourceMappingURL=DataSourceFactory.js.map