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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignalService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../di/types");
let SignalService = class SignalService {
    constructor(dataSource, webSocketServer) {
        this.dataSource = dataSource;
        this.webSocketServer = webSocketServer;
        this.isRunning = false;
        this.subscribedStocks = new Set();
        this.setupEventHandlers();
    }
    async start() {
        if (this.isRunning) {
            console.log('⚠️ SignalService is already running');
            return;
        }
        console.log('🚀 Starting SignalService...');
        try {
            // Start WebSocket server
            await this.webSocketServer.start(8080);
            // Connect to data source
            await this.dataSource.connect();
            this.isRunning = true;
            console.log('✅ SignalService started successfully');
        }
        catch (error) {
            console.error('❌ Failed to start SignalService:', error);
            throw error;
        }
    }
    async stop() {
        if (!this.isRunning) {
            console.log('⚠️ SignalService is not running');
            return;
        }
        console.log('🛑 Stopping SignalService...');
        try {
            // Disconnect from data source
            await this.dataSource.disconnect();
            // Stop WebSocket server
            await this.webSocketServer.stop();
            this.isRunning = false;
            this.subscribedStocks.clear();
            console.log('✅ SignalService stopped successfully');
        }
        catch (error) {
            console.error('❌ Failed to stop SignalService:', error);
            throw error;
        }
    }
    async subscribeToStock(symbol) {
        const upperSymbol = symbol.toUpperCase();
        if (this.subscribedStocks.has(upperSymbol)) {
            console.log(`⚠️ Already subscribed to ${upperSymbol}`);
            return;
        }
        try {
            await this.dataSource.subscribe(upperSymbol);
            this.subscribedStocks.add(upperSymbol);
            console.log(`📡 Subscribed to ${upperSymbol} (${this.subscribedStocks.size} total)`);
        }
        catch (error) {
            console.error(`❌ Failed to subscribe to ${upperSymbol}:`, error);
            throw error;
        }
    }
    async unsubscribeFromStock(symbol) {
        const upperSymbol = symbol.toUpperCase();
        if (!this.subscribedStocks.has(upperSymbol)) {
            console.log(`⚠️ Not subscribed to ${upperSymbol}`);
            return;
        }
        try {
            await this.dataSource.unsubscribe(upperSymbol);
            this.subscribedStocks.delete(upperSymbol);
            console.log(`📡 Unsubscribed from ${upperSymbol} (${this.subscribedStocks.size} remaining)`);
        }
        catch (error) {
            console.error(`❌ Failed to unsubscribe from ${upperSymbol}:`, error);
            throw error;
        }
    }
    getConnectionStatus() {
        return this.dataSource.getConnectionStatus();
    }
    getSubscribedStocks() {
        return Array.from(this.subscribedStocks);
    }
    setupEventHandlers() {
        console.log('🔧 Setting up event handlers...');
        // Handle signals from data source
        this.dataSource.onSignal((signal) => {
            console.log(`📊 Received signal: ${signal.symbol} ${signal.recommendation} (${Math.round(signal.confidence * 100)}%)`);
            // Broadcast signal to WebSocket clients subscribed to this symbol
            this.webSocketServer.broadcastToSubscribers(signal.symbol, {
                type: 'signal',
                data: signal
            });
        });
        console.log('✅ Signal callback registered with data source');
        // Handle data source connection status changes
        this.dataSource.onConnectionStatusChange((status) => {
            console.log(`🔌 Data source status: ${status}`);
            // Broadcast status to all WebSocket clients
            this.webSocketServer.broadcast({
                type: 'status',
                data: {
                    dataSourceStatus: status,
                    timestamp: new Date().toISOString()
                }
            });
        });
        // Handle WebSocket client subscriptions
        this.webSocketServer.onClientSubscribe(async (clientId, symbol) => {
            console.log(`👤 Client ${clientId} wants to subscribe to ${symbol}`);
            // Subscribe to the stock if we're not already subscribed
            if (!this.subscribedStocks.has(symbol)) {
                try {
                    await this.subscribeToStock(symbol);
                }
                catch (error) {
                    console.error(`❌ Failed to subscribe to ${symbol} for client ${clientId}:`, error);
                }
            }
        });
        // Handle WebSocket client unsubscriptions
        this.webSocketServer.onClientUnsubscribe(async (clientId, symbol) => {
            console.log(`👤 Client ${clientId} unsubscribed from ${symbol}`);
            // Check if any other clients are still subscribed to this symbol
            // For now, we'll keep the subscription active to avoid complexity
            // In a production system, you'd want to track per-client subscriptions
        });
        // Handle client connections
        this.webSocketServer.onClientConnect((clientId) => {
            console.log(`👋 New client connected: ${clientId} (${this.webSocketServer.getConnectedClients()} total)`);
        });
        // Handle client disconnections
        this.webSocketServer.onClientDisconnect((clientId) => {
            console.log(`👋 Client disconnected: ${clientId} (${this.webSocketServer.getConnectedClients()} remaining)`);
        });
    }
};
exports.SignalService = SignalService;
exports.SignalService = SignalService = __decorate([
    (0, inversify_1.injectable)(),
    __param(0, (0, inversify_1.inject)(types_1.TYPES.DataSource)),
    __param(1, (0, inversify_1.inject)(types_1.TYPES.WebSocketServer)),
    __metadata("design:paramtypes", [Object, Object])
], SignalService);
//# sourceMappingURL=SignalService.js.map