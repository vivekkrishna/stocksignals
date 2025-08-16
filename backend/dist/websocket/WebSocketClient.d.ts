import { EventEmitter } from 'events';
import { UserSubscription } from './WebSocketGateway';
/**
 * WebSocket client configuration
 */
export interface WebSocketClientConfig {
    url: string;
    userId: string;
    reconnectInterval: number;
    maxReconnectAttempts: number;
    heartbeatInterval: number;
}
/**
 * WebSocket client for connecting to the trading signals gateway
 *
 * Provides automatic reconnection, subscription management, and
 * message handling for receiving real-time trading signals.
 */
export declare class WebSocketClient extends EventEmitter {
    private ws;
    private config;
    private reconnectAttempts;
    private reconnectTimer;
    private heartbeatTimer;
    private isConnected;
    private isReconnecting;
    private subscription;
    constructor(config: WebSocketClientConfig);
    /**
     * Connect to the WebSocket gateway
     */
    connect(): Promise<void>;
    /**
     * Disconnect from the WebSocket gateway
     */
    disconnect(): void;
    /**
     * Subscribe to stock symbols
     */
    subscribe(symbols: string[], confidenceThreshold?: number, preferences?: Partial<UserSubscription['preferences']>): void;
    /**
     * Unsubscribe from stock symbols
     */
    unsubscribe(symbols: string[]): void;
    /**
     * Update user preferences
     */
    updatePreferences(preferences: Partial<UserSubscription['preferences']>): void;
    /**
     * Get current connection status
     */
    getConnectionStatus(): {
        isConnected: boolean;
        isReconnecting: boolean;
        reconnectAttempts: number;
        subscription: Partial<UserSubscription>;
    };
    /**
     * Handle incoming messages from the gateway
     */
    private handleMessage;
    /**
     * Handle disconnection
     */
    private handleDisconnection;
    /**
     * Attempt to reconnect to the gateway
     */
    private attemptReconnection;
    /**
     * Send message to the gateway
     */
    private sendMessage;
    /**
     * Start heartbeat monitoring
     */
    private startHeartbeat;
    /**
     * Stop heartbeat monitoring
     */
    private stopHeartbeat;
    /**
     * Stop reconnection attempts
     */
    private stopReconnection;
}
//# sourceMappingURL=WebSocketClient.d.ts.map