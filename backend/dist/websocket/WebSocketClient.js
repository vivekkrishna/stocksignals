"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketClient = void 0;
const ws_1 = __importDefault(require("ws"));
const events_1 = require("events");
/**
 * WebSocket client for connecting to the trading signals gateway
 *
 * Provides automatic reconnection, subscription management, and
 * message handling for receiving real-time trading signals.
 */
class WebSocketClient extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.ws = null;
        this.reconnectAttempts = 0;
        this.reconnectTimer = null;
        this.heartbeatTimer = null;
        this.isConnected = false;
        this.isReconnecting = false;
        this.subscription = {};
        this.config = config;
    }
    /**
     * Connect to the WebSocket gateway
     */
    async connect() {
        if (this.isConnected || this.isReconnecting) {
            return;
        }
        return new Promise((resolve, reject) => {
            const wsUrl = `${this.config.url}?userId=${encodeURIComponent(this.config.userId)}`;
            this.ws = new ws_1.default(wsUrl);
            const connectionTimeout = setTimeout(() => {
                if (this.ws) {
                    this.ws.terminate();
                }
                reject(new Error('Connection timeout'));
            }, 10000);
            this.ws.on('open', () => {
                clearTimeout(connectionTimeout);
                this.isConnected = true;
                this.isReconnecting = false;
                this.reconnectAttempts = 0;
                this.startHeartbeat();
                this.emit('connected');
                resolve();
            });
            this.ws.on('message', (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    this.handleMessage(message);
                }
                catch (error) {
                    this.emit('error', new Error('Failed to parse message'));
                }
            });
            this.ws.on('close', (code, reason) => {
                clearTimeout(connectionTimeout);
                this.handleDisconnection(code, reason.toString());
            });
            this.ws.on('error', (error) => {
                clearTimeout(connectionTimeout);
                this.emit('error', error);
                if (!this.isConnected) {
                    reject(error);
                }
            });
            this.ws.on('ping', () => {
                if (this.ws) {
                    this.ws.pong();
                }
            });
        });
    }
    /**
     * Disconnect from the WebSocket gateway
     */
    disconnect() {
        this.stopHeartbeat();
        this.stopReconnection();
        if (this.ws) {
            this.ws.close(1000, 'Client disconnect');
            this.ws = null;
        }
        this.isConnected = false;
        this.isReconnecting = false;
    }
    /**
     * Subscribe to stock symbols
     */
    subscribe(symbols, confidenceThreshold, preferences) {
        if (!this.isConnected) {
            throw new Error('Not connected to WebSocket gateway');
        }
        const subscriptionData = { symbols };
        if (confidenceThreshold !== undefined) {
            subscriptionData.confidenceThreshold = confidenceThreshold;
        }
        if (preferences) {
            subscriptionData.preferences = preferences;
        }
        this.sendMessage({
            type: 'subscribe',
            data: subscriptionData
        });
        // Update local subscription state
        this.subscription.symbols = [...(this.subscription.symbols || []), ...symbols];
        if (confidenceThreshold !== undefined) {
            this.subscription.confidenceThreshold = confidenceThreshold;
        }
        if (preferences) {
            this.subscription.preferences = {
                ...this.subscription.preferences,
                ...preferences
            };
        }
    }
    /**
     * Unsubscribe from stock symbols
     */
    unsubscribe(symbols) {
        if (!this.isConnected) {
            throw new Error('Not connected to WebSocket gateway');
        }
        this.sendMessage({
            type: 'unsubscribe',
            data: { symbols }
        });
        // Update local subscription state
        if (this.subscription.symbols) {
            this.subscription.symbols = this.subscription.symbols.filter(symbol => !symbols.includes(symbol));
        }
    }
    /**
     * Update user preferences
     */
    updatePreferences(preferences) {
        if (!this.isConnected) {
            throw new Error('Not connected to WebSocket gateway');
        }
        this.sendMessage({
            type: 'update_preferences',
            data: preferences
        });
        // Update local subscription state
        this.subscription.preferences = {
            ...this.subscription.preferences,
            ...preferences
        };
    }
    /**
     * Get current connection status
     */
    getConnectionStatus() {
        return {
            isConnected: this.isConnected,
            isReconnecting: this.isReconnecting,
            reconnectAttempts: this.reconnectAttempts,
            subscription: this.subscription
        };
    }
    /**
     * Handle incoming messages from the gateway
     */
    handleMessage(message) {
        switch (message.type) {
            case 'instant_signal':
                this.emit('instant_signal', message.data);
                break;
            case 'comprehensive_analysis':
                this.emit('comprehensive_analysis', message.data);
                break;
            case 'connection_status':
                this.emit('connection_status', message.data);
                break;
            case 'subscription_update':
                this.emit('subscription_update', message.data);
                break;
            case 'heartbeat':
                // Heartbeat received, connection is alive
                break;
            case 'error':
                this.emit('error', new Error(message.data.message));
                break;
            default:
                this.emit('unknown_message', message);
        }
        // Emit all messages for debugging/logging
        this.emit('message', message);
    }
    /**
     * Handle disconnection
     */
    handleDisconnection(code, reason) {
        this.isConnected = false;
        this.stopHeartbeat();
        this.emit('disconnected', { code, reason });
        // Attempt reconnection if not a clean close
        if (code !== 1000 && this.reconnectAttempts < this.config.maxReconnectAttempts) {
            this.attemptReconnection();
        }
    }
    /**
     * Attempt to reconnect to the gateway
     */
    attemptReconnection() {
        if (this.isReconnecting) {
            return;
        }
        this.isReconnecting = true;
        this.reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 30000);
        this.emit('reconnecting', { attempt: this.reconnectAttempts, delay });
        this.reconnectTimer = setTimeout(async () => {
            try {
                await this.connect();
                // Restore subscription after reconnection
                if (this.subscription.symbols && this.subscription.symbols.length > 0) {
                    this.subscribe(this.subscription.symbols, this.subscription.confidenceThreshold, this.subscription.preferences);
                }
                this.emit('reconnected');
            }
            catch (error) {
                this.isReconnecting = false;
                this.emit('reconnection_failed', error);
                // Try again if we haven't exceeded max attempts
                if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
                    this.attemptReconnection();
                }
                else {
                    this.emit('reconnection_exhausted');
                }
            }
        }, delay);
    }
    /**
     * Send message to the gateway
     */
    sendMessage(message) {
        if (!this.ws || this.ws.readyState !== ws_1.default.OPEN) {
            throw new Error('WebSocket is not connected');
        }
        this.ws.send(JSON.stringify(message));
    }
    /**
     * Start heartbeat monitoring
     */
    startHeartbeat() {
        this.heartbeatTimer = setInterval(() => {
            this.sendMessage({ type: 'heartbeat' });
        }, this.config.heartbeatInterval);
    }
    /**
     * Stop heartbeat monitoring
     */
    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }
    /**
     * Stop reconnection attempts
     */
    stopReconnection() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.isReconnecting = false;
    }
}
exports.WebSocketClient = WebSocketClient;
//# sourceMappingURL=WebSocketClient.js.map