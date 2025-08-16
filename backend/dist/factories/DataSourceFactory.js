"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataSourceFactory = void 0;
const inversify_1 = require("inversify");
const MockSignalDataSource_1 = require("../services/data-sources/MockSignalDataSource");
const BenzingaSignalDataSource_1 = require("../services/data-sources/BenzingaSignalDataSource");
const WebSocketServerImpl_1 = require("../websocket/WebSocketServerImpl");
let DataSourceFactory = class DataSourceFactory {
    createDataSource(config) {
        console.log(`🏭 DataSourceFactory: Creating data source in ${config.mode} mode`);
        switch (config.mode) {
            case 'mock':
                return new MockSignalDataSource_1.MockSignalDataSource(config);
            case 'real':
                // For now, use Benzinga as the primary real data source
                if (!config.apiKey) {
                    console.warn('⚠️ No Benzinga API key provided, falling back to mock data');
                    return new MockSignalDataSource_1.MockSignalDataSource(config);
                }
                return new BenzingaSignalDataSource_1.BenzingaSignalDataSource(config);
            default:
                console.warn(`⚠️ Unknown data source mode: ${config.mode}, using mock data`);
                return new MockSignalDataSource_1.MockSignalDataSource(config);
        }
    }
    createWebSocketServer(config) {
        console.log(`🏭 DataSourceFactory: Creating WebSocket server on port ${config.port}`);
        return new WebSocketServerImpl_1.WebSocketServerImpl(config);
    }
};
exports.DataSourceFactory = DataSourceFactory;
exports.DataSourceFactory = DataSourceFactory = __decorate([
    (0, inversify_1.injectable)()
], DataSourceFactory);
//# sourceMappingURL=DataSourceFactory.js.map