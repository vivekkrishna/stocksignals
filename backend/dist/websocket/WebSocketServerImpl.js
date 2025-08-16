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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketServerImpl = void 0;
const inversify_1 = require("inversify");
const ws_1 = __importDefault(require("ws"));
let WebSocketServerImpl = class WebSocketServerImpl {
    constructor(config) {
        this.clients = new Map();
        this.config = config;
    }
    async start(port, httpServer) {
        return new Promise((resolve, reject) => {
            try {
                // If httpServer is provided, attach to it; otherwise create standalone
                this.server = httpServer
                    ? new ws_1.default.Server({
                        server: httpServer,
                        maxPayload: 16 * 1024, // 16KB max message size
                    })
                    : new ws_1.default.Server({
                        port: port || this.config.port,
                        maxPayload: 16 * 1024, // 16KB max message size
                    });
                this.server.on('connection', (ws, request) => {
                    this.handleClientConnection(ws, request);
                });
                this.server.on('listening', () => {
                    console.log(`🚀 WebSocket server started on port ${port || this.config.port}`);
                    this.startHeartbeat();
                    resolve();
                });
                this.server.on('error', (error) => {
                    console.error('❌ WebSocket server error:', error);
                    reject(error);
                });
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async stop() {
        return new Promise((resolve) => {
            if (this.heartbeatInterval) {
                clearInterval(this.heartbeatInterval);
                this.heartbeatInterval = undefined;
            }
            // Close all client connections
            this.clients.forEach((client) => {
                client.ws.close();
            });
            this.clients.clear();
            if (this.server) {
                this.server.close(() => {
                    console.log('🛑 WebSocket server stopped');
                    resolve();
                });
            }
            else {
                resolve();
            }
        });
    }
    broadcast(message) {
        const messageStr = JSON.stringify(message);
        this.clients.forEach((client) => {
            if (client.ws.readyState === ws_1.default.OPEN) {
                try {
                    client.ws.send(messageStr);
                }
                catch (error) {
                    console.warn('⚠️ Failed to send broadcast message to client:', client.id, error);
                }
            }
        });
    }
    broadcastToSubscribers(symbol, message) {
        const messageStr = JSON.stringify(message);
        this.clients.forEach((client) => {
            if (client.subscribedSymbols.has(symbol) && client.ws.readyState === ws_1.default.OPEN) {
                try {
                    client.ws.send(messageStr);
                }
                catch (error) {
                    console.warn(`⚠️ Failed to send ${symbol} message to client:`, client.id, error);
                }
            }
        });
    }
    getConnectedClients() {
        return this.clients.size;
    }
    onClientConnect(callback) {
        this.onClientConnectCallback = callback;
    }
    onClientDisconnect(callback) {
        this.onClientDisconnectCallback = callback;
    }
    onClientSubscribe(callback) {
        this.onClientSubscribeCallback = callback;
    }
    onClientUnsubscribe(callback) {
        this.onClientUnsubscribeCallback = callback;
    }
    sendToClient(clientId, message) {
        const client = this.clients.get(clientId);
        if (client && client.ws.readyState === ws_1.default.OPEN) {
            try {
                client.ws.send(JSON.stringify(message));
            }
            catch (error) {
                console.warn(`⚠️ Failed to send message to client ${clientId}:`, error);
            }
        }
    }
    handleClientConnection(ws, request) {
        const clientId = this.generateClientId();
        const client = {
            id: clientId,
            ws,
            subscribedSymbols: new Set(),
            lastHeartbeat: Date.now()
        };
        this.clients.set(clientId, client);
        console.log(`👋 Client connected: ${clientId} (${this.clients.size} total)`);
        // Send welcome message
        this.sendToClient(clientId, {
            type: 'status',
            data: {
                message: 'Connected to Stock Trading Assistant',
                clientId,
                timestamp: new Date().toISOString()
            }
        });
        // Handle incoming messages
        ws.on('message', (data) => {
            try {
                const message = JSON.parse(data.toString());
                this.handleClientMessage(clientId, message);
            }
            catch (error) {
                console.warn(`⚠️ Invalid message from client ${clientId}:`, error);
                this.sendToClient(clientId, {
                    type: 'error',
                    data: { message: 'Invalid message format' }
                });
            }
        });
        // Handle client disconnect
        ws.on('close', () => {
            console.log(`👋 Client disconnected: ${clientId}`);
            this.clients.delete(clientId);
            this.onClientDisconnectCallback?.(clientId);
        });
        // Handle WebSocket errors
        ws.on('error', (error) => {
            console.warn(`⚠️ WebSocket error for client ${clientId}:`, error);
        });
        // Handle pong responses (for heartbeat)
        ws.on('pong', () => {
            const client = this.clients.get(clientId);
            if (client) {
                client.lastHeartbeat = Date.now();
            }
        });
        this.onClientConnectCallback?.(clientId);
    }
    handleClientMessage(clientId, message) {
        const client = this.clients.get(clientId);
        if (!client)
            return;
        switch (message.type) {
            case 'subscribe':
                if (message.symbol && typeof message.symbol === 'string') {
                    client.subscribedSymbols.add(message.symbol.toUpperCase());
                    console.log(`📡 Client ${clientId} subscribed to ${message.symbol}`);
                    this.onClientSubscribeCallback?.(clientId, message.symbol.toUpperCase());
                    this.sendToClient(clientId, {
                        type: 'status',
                        data: {
                            message: `Subscribed to ${message.symbol}`,
                            symbol: message.symbol.toUpperCase()
                        }
                    });
                }
                break;
            case 'unsubscribe':
                if (message.symbol && typeof message.symbol === 'string') {
                    client.subscribedSymbols.delete(message.symbol.toUpperCase());
                    console.log(`📡 Client ${clientId} unsubscribed from ${message.symbol}`);
                    this.onClientUnsubscribeCallback?.(clientId, message.symbol.toUpperCase());
                    this.sendToClient(clientId, {
                        type: 'status',
                        data: {
                            message: `Unsubscribed from ${message.symbol}`,
                            symbol: message.symbol.toUpperCase()
                        }
                    });
                }
                break;
            case 'ping':
                this.sendToClient(clientId, {
                    type: 'pong',
                    data: { timestamp: new Date().toISOString() }
                });
                break;
            default:
                console.warn(`⚠️ Unknown message type from client ${clientId}:`, message.type);
                this.sendToClient(clientId, {
                    type: 'error',
                    data: { message: `Unknown message type: ${message.type}` }
                });
        }
    }
    startHeartbeat() {
        const interval = this.config.heartbeatInterval || 30000;
        this.heartbeatInterval = setInterval(() => {
            const now = Date.now();
            const timeout = interval * 2; // Allow 2x heartbeat interval before considering dead
            this.clients.forEach((client, clientId) => {
                if (client.ws.readyState === ws_1.default.OPEN) {
                    // Send ping
                    client.ws.ping();
                    // Check if client is still alive
                    if (now - client.lastHeartbeat > timeout) {
                        console.log(`💀 Client ${clientId} timed out, closing connection`);
                        client.ws.close();
                    }
                }
                else {
                    // Clean up dead connections
                    this.clients.delete(clientId);
                }
            });
        }, interval);
    }
    generateClientId() {
        return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
};
exports.WebSocketServerImpl = WebSocketServerImpl;
exports.WebSocketServerImpl = WebSocketServerImpl = __decorate([
    (0, inversify_1.injectable)(),
    __metadata("design:paramtypes", [Object])
], WebSocketServerImpl);
//# sourceMappingURL=WebSocketServerImpl.js.map