"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketStrategy = void 0;
const inversify_1 = require("inversify");
const connection_1 = require("../../../../shared/types/connection");
let WebSocketStrategy = class WebSocketStrategy {
    constructor() {
        this.method = connection_1.ConnectionMethod.WEBSOCKET;
    }
    async connect(config) {
        return new Promise((resolve, reject) => {
            try {
                const WebSocketClass = global.WebSocket;
                if (!WebSocketClass) {
                    throw new Error('WebSocket not available');
                }
                this.webSocket = new WebSocketClass(config.url);
                const timeout = setTimeout(() => {
                    reject(new Error('WebSocket connection timeout'));
                }, config.timeout ?? 30000);
                this.webSocket.onopen = () => {
                    clearTimeout(timeout);
                    resolve();
                };
                this.webSocket.onerror = () => {
                    clearTimeout(timeout);
                    reject(new Error('WebSocket connection failed'));
                };
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async disconnect() {
        if (this.webSocket) {
            this.webSocket.close();
            this.webSocket = undefined;
        }
    }
    async isHealthy() {
        return this.webSocket?.readyState === 1; // WebSocket.OPEN
    }
    getMethod() {
        return this.method;
    }
    onMessage(callback) {
        if (this.webSocket) {
            this.webSocket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    callback(data);
                }
                catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            };
        }
    }
};
exports.WebSocketStrategy = WebSocketStrategy;
exports.WebSocketStrategy = WebSocketStrategy = __decorate([
    (0, inversify_1.injectable)()
], WebSocketStrategy);
//# sourceMappingURL=WebSocketStrategy.js.map