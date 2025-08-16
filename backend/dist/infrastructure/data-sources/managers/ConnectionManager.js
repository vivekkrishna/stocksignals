"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConnectionManager = void 0;
const inversify_1 = require("inversify");
const connection_1 = require("../../../../shared/types/connection");
const types_1 = require("../../../di/types");
let ConnectionManager = class ConnectionManager {
    constructor(healthMonitor, metricsCollector, config) {
        this.healthMonitor = healthMonitor;
        this.metricsCollector = metricsCollector;
        this.config = config;
        this.connectionState = connection_1.ConnectionState.DISCONNECTED;
        this.strategies = new Map();
    }
    addStrategy(method, strategy) {
        this.strategies.set(method, strategy);
    }
    async connect() {
        if (this.connectionState === connection_1.ConnectionState.CONNECTING ||
            this.connectionState === connection_1.ConnectionState.CONNECTED) {
            return;
        }
        this.connectionState = connection_1.ConnectionState.CONNECTING;
        this.metricsCollector.recordConnectionAttempt();
        for (const method of this.config.connectionMethodOrder) {
            const strategy = this.strategies.get(method);
            if (!strategy)
                continue;
            try {
                await this.connectWithStrategy(strategy);
                this.currentStrategy = strategy;
                this.connectionState = connection_1.ConnectionState.CONNECTED;
                this.metricsCollector.recordSuccessfulConnection();
                this.healthMonitor.startMonitoring();
                return;
            }
            catch (error) {
                console.warn(`Connection method ${method} failed:`, error);
                continue;
            }
        }
        this.connectionState = connection_1.ConnectionState.FAILED;
        this.metricsCollector.recordFailedConnection();
        throw new Error('All connection methods failed');
    }
    async disconnect() {
        this.connectionState = connection_1.ConnectionState.DISCONNECTED;
        this.healthMonitor.stopMonitoring();
        if (this.currentStrategy) {
            await this.currentStrategy.disconnect();
            this.currentStrategy = undefined;
        }
    }
    getConnectionState() {
        return this.connectionState;
    }
    getCurrentMethod() {
        return this.currentStrategy?.getMethod() ?? connection_1.ConnectionMethod.HTTP_POLLING;
    }
    async switchToFallback() {
        const currentMethod = this.getCurrentMethod();
        const currentIndex = this.config.connectionMethodOrder.indexOf(currentMethod);
        if (currentIndex < this.config.connectionMethodOrder.length - 1) {
            const nextMethod = this.config.connectionMethodOrder[currentIndex + 1];
            const nextStrategy = this.strategies.get(nextMethod);
            if (nextStrategy) {
                await this.currentStrategy?.disconnect();
                await this.connectWithStrategy(nextStrategy);
                this.currentStrategy = nextStrategy;
            }
        }
    }
    async connectWithStrategy(strategy) {
        const config = this.getConfigForStrategy(strategy.getMethod());
        await strategy.connect(config);
    }
    getConfigForStrategy(method) {
        switch (method) {
            case connection_1.ConnectionMethod.WEBSOCKET:
                return this.config.webSocketConfig;
            case connection_1.ConnectionMethod.SSE:
                return this.config.sseConfig;
            default:
                return {};
        }
    }
};
exports.ConnectionManager = ConnectionManager;
exports.ConnectionManager = ConnectionManager = __decorate([
    (0, inversify_1.injectable)(),
    __param(0, (0, inversify_1.inject)(types_1.TYPES.HealthMonitor)),
    __param(1, (0, inversify_1.inject)(types_1.TYPES.MetricsCollector)),
    __param(2, (0, inversify_1.inject)(types_1.TYPES.ConnectionConfig)),
    __metadata("design:paramtypes", [Object, Object, typeof (_a = typeof connection_1.ConnectionConfig !== "undefined" && connection_1.ConnectionConfig) === "function" ? _a : Object])
], ConnectionManager);
//# sourceMappingURL=ConnectionManager.js.map