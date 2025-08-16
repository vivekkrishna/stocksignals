import { WebSocket } from 'ws';
import { EventEmitter } from 'events';
import { Recommendation } from '../interfaces/Recommendation';
/**
 * WebSocket message types for real-time communication
 */
export type WebSocketMessageType = 'instant_signal' | 'comprehensive_analysis' | 'connection_status' | 'subscription_update' | 'heartbeat' | 'error';
/**
 * Base interface for all WebSocket messages
 */
export interface WebSocketMessage {
    id: string;
    type: WebSocketMessageType;
    timestamp: Date;
    data: unknown;
}
/**
 * Instant signal message for fast-path recommendations
 */
export interface InstantSignalMessage extends WebSocketMessage {
    type: 'instant_signal';
    data: {
        symbol: string;
        recommendation: Recommendation;
        processingTimeMs: number;
        source: 'cache' | 'fast_analysis';
    };
}
/**
 * Comprehensive analysis message for detailed recommendations
 */
export interface ComprehensiveAnalysisMessage extends WebSocketMessage {
    type: 'comprehensive_analysis';
    data: {
        symbol: string;
        recommendation: Recommendation;
        previousRecommendation?: Recommendation | undefined;
        analysisDetails: {
            processingTimeMs: number;
            dataSourcesUsed: string[];
            confidenceImprovement: number;
        };
    };
}
/**
 * Connection status message
 */
export interface ConnectionStatusMessage extends WebSocketMessage {
    type: 'connection_status';
    data: {
        status: 'connected' | 'disconnected' | 'reconnecting' | 'error';
        message?: string | undefined;
        serverTime: Date;
    };
}
/**
 * User subscription configuration
 */
export interface UserSubscription {
    userId: string;
    symbols: string[];
    confidenceThreshold: number;
    messageTypes: WebSocketMessageType[];
    preferences: {
        instantSignals: boolean;
        comprehensiveAnalysis: boolean;
        streamEvents: boolean;
    };
}
/**
 * Connected user session information
 */
export interface UserSession {
    id: string;
    userId: string;
    websocket: WebSocket;
    subscription: UserSubscription;
    lastHeartbeat: Date;
    connectionTime: Date;
    isAlive: boolean;
}
/**
 * WebSocket gateway configuration
 */
export interface WebSocketGatewayConfig {
    port: number;
    heartbeatInterval: number;
    connectionTimeout: number;
    maxConnections: number;
    enableCompression: boolean;
}
/**
 * WebSocket Gateway for real-time user notifications
 *
 * Provides bidirectional communication between the trading system and users,
 * supporting personalized signal delivery, subscription management, and
 * connection health monitoring.
 */
export declare class WebSocketGateway extends EventEmitter {
    private server;
    private sessions;
    private userSessions;
    private heartbeatTimer;
    private config;
    private isRunning;
    constructor(config: WebSocketGatewayConfig);
    /**
     * Start the WebSocket gateway server
     */
    start(): Promise<void>;
    /**
     * Stop the WebSocket gateway server
     */
    stop(): Promise<void>;
    /**
     * Broadcast instant signal to subscribed users
     */
    broadcastInstantSignal(symbol: string, recommendation: Recommendation, processingTimeMs: number, source?: 'cache' | 'fast_analysis'): void;
    /**
     * Broadcast comprehensive analysis to subscribed users
     */
    broadcastComprehensiveAnalysis(symbol: string, recommendation: Recommendation, previousRecommendation: Recommendation | undefined, analysisDetails: {
        processingTimeMs: number;
        dataSourcesUsed: string[];
        confidenceImprovement: number;
    }): void;
    /**
     * Update user subscription
     */
    updateUserSubscription(userId: string, subscription: Partial<UserSubscription>): void;
    /**
     * Get current connection statistics
     */
    getConnectionStats(): {
        totalConnections: number;
        activeUsers: number;
        subscriptionsBySymbol: Record<string, number>;
    };
    /**
     * Setup WebSocket server event handlers
     */
    private setupServerEventHandlers;
    /**
     * Handle new WebSocket connection
     */
    private handleNewConnection;
    /**
     * Setup individual WebSocket connection handlers
     */
    private setupWebSocketHandlers;
    /**
     * Handle messages from clients
     */
    private handleClientMessage;
    /**
     * Handle subscription requests
     */
    private handleSubscription;
    /**
     * Handle unsubscription requests
     */
    private handleUnsubscription;
    /**
     * Handle heartbeat from client
     */
    private handleHeartbeat;
    /**
     * Handle preferences update
     */
    private handlePreferencesUpdate;
    /**
     * Handle connection close
     */
    private handleConnectionClose;
    /**
     * Send connection status message
     */
    private sendConnectionStatus;
    /**
     * Send error message to session
     */
    private sendError;
    /**
     * Send message to specific session
     */
    private sendToSession;
    /**
     * Broadcast message to subscribers of a symbol
     */
    private broadcastToSubscribers;
    /**
     * Get subscriber count for a symbol
     */
    private getSubscriberCount;
    /**
     * Start heartbeat monitoring
     */
    private startHeartbeat;
    /**
     * Stop heartbeat monitoring
     */
    private stopHeartbeat;
    /**
     * Perform heartbeat check on all connections
     */
    private performHeartbeat;
}
//# sourceMappingURL=WebSocketGateway.d.ts.map