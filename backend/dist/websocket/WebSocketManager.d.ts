import { EventEmitter } from 'events';
import { WebSocketGatewayConfig } from './WebSocketGateway';
import { Recommendation } from '../interfaces/Recommendation';
import { StreamEvent } from '../interfaces/StreamEvent';
/**
 * WebSocket manager configuration
 */
export interface WebSocketManagerConfig {
    gateway: WebSocketGatewayConfig;
    enableMetrics: boolean;
    metricsInterval: number;
}
/**
 * Metrics for WebSocket operations
 */
export interface WebSocketMetrics {
    totalConnections: number;
    activeUsers: number;
    messagesPerSecond: number;
    signalsBroadcast: number;
    analysisDelivered: number;
    averageLatency: number;
    errorRate: number;
    uptime: number;
}
/**
 * WebSocket Manager
 *
 * Manages the WebSocket gateway and provides high-level interfaces
 * for broadcasting trading signals and managing user connections.
 * Integrates with the dual-path signal processing system.
 */
export declare class WebSocketManager extends EventEmitter {
    private gateway;
    private config;
    private metrics;
    private metricsTimer;
    private startTime;
    private messageCount;
    private errorCount;
    private latencySum;
    private latencyCount;
    constructor(config: WebSocketManagerConfig);
    /**
     * Start the WebSocket manager
     */
    start(): Promise<void>;
    /**
     * Stop the WebSocket manager
     */
    stop(): Promise<void>;
    /**
     * Broadcast instant signal (fast path - <1 second)
     *
     * This method is called by the FastPathSignalGenerator when
     * a cached scenario match is found.
     */
    broadcastInstantSignal(symbol: string, recommendation: Recommendation, processingTimeMs: number): void;
    /**
     * Broadcast comprehensive analysis (background path - <6 seconds)
     *
     * This method is called by the ComprehensiveAnalysisEngine when
     * detailed analysis is complete.
     */
    broadcastComprehensiveAnalysis(symbol: string, recommendation: Recommendation, previousRecommendation: Recommendation | undefined, analysisDetails: {
        processingTimeMs: number;
        dataSourcesUsed: string[];
        confidenceImprovement: number;
    }): void;
    /**
     * Broadcast stream event for live activity feed
     */
    broadcastStreamEvent(event: StreamEvent): void;
    /**
     * Update user subscription
     */
    updateUserSubscription(userId: string, subscription: any): void;
    /**
     * Get current metrics
     */
    getMetrics(): WebSocketMetrics;
    /**
     * Get connection statistics
     */
    getConnectionStats(): {
        totalConnections: number;
        activeUsers: number;
        subscriptionsBySymbol: Record<string, number>;
    };
    /**
     * Get subscriber count for a symbol
     */
    getSubscriberCount(symbol: string): number;
    /**
     * Check if the manager is ready to broadcast signals
     */
    isReady(): boolean;
    /**
     * Setup gateway event handlers
     */
    private setupGatewayEventHandlers;
    /**
     * Start metrics collection
     */
    private startMetricsCollection;
    /**
     * Stop metrics collection
     */
    private stopMetricsCollection;
    /**
     * Update metrics
     */
    private updateMetrics;
    /**
     * Track latency for metrics
     */
    private trackLatency;
}
/**
 * Default configuration for WebSocket manager
 */
export declare const DEFAULT_WEBSOCKET_CONFIG: WebSocketManagerConfig;
//# sourceMappingURL=WebSocketManager.d.ts.map