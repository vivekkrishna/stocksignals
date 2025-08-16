"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSEStrategy = void 0;
const inversify_1 = require("inversify");
const connection_1 = require("../../../../shared/types/connection");
let SSEStrategy = class SSEStrategy {
    constructor() {
        this.method = connection_1.ConnectionMethod.SSE;
    }
    async connect(config) {
        return new Promise((resolve, reject) => {
            try {
                const EventSourceClass = global.EventSource;
                if (!EventSourceClass) {
                    throw new Error('EventSource not available');
                }
                this.eventSource = new EventSourceClass(config.url);
                const timeout = setTimeout(() => {
                    reject(new Error('SSE connection timeout'));
                }, config.timeout ?? 30000);
                this.eventSource.onopen = () => {
                    clearTimeout(timeout);
                    resolve();
                };
                this.eventSource.onerror = () => {
                    clearTimeout(timeout);
                    reject(new Error('SSE connection failed'));
                };
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async disconnect() {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = undefined;
        }
    }
    async isHealthy() {
        return this.eventSource?.readyState === 1; // EventSource.OPEN
    }
    getMethod() {
        return this.method;
    }
    onMessage(callback) {
        if (this.eventSource) {
            this.eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    callback(data);
                }
                catch (error) {
                    console.error('Failed to parse SSE message:', error);
                }
            };
        }
    }
};
exports.SSEStrategy = SSEStrategy;
exports.SSEStrategy = SSEStrategy = __decorate([
    (0, inversify_1.injectable)()
], SSEStrategy);
//# sourceMappingURL=SSEStrategy.js.map