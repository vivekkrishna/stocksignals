"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_WEBSOCKET_CONFIG = exports.WebSocketManager = void 0;
const events_1 = require("events");
const WebSocketGateway_1 = require("./WebSocketGateway");
/**
 * WebSocket Manager
 *
 * Manages the WebSocket gateway and provides high-level interfaces
 * for broadcasting trading signals and managing user connections.
 * Integrates with the dual-path signal processing system.
 */
class WebSocketManager extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.metricsTimer = null;
        this.messageCount = 0;
        this.errorCount = 0;
        this.latencySum = 0;
        this.latencyCount = 0;
        this.config = config;
        this.gateway = new WebSocketGateway_1.WebSocketGateway(config.gateway);
        this.startTime = new Date();
        this.metrics = {
            totalConnections: 0,
            activeUsers: 0,
            messagesPerSecond: 0,
            signalsBroadcast: 0,
            analysisDelivered: 0,
            averageLatency: 0,
            errorRate: 0,
            uptime: 0
        };
        this.setupGatewayEventHandlers();
    }
    /**
     * Start the WebSocket manager
     */
    async start() {
        await this.gateway.start();
        if (this.config.enableMetrics) {
            this.startMetricsCollection();
        }
        this.emit('manager_started');
    }
    /**
     * Stop the WebSocket manager
     */
    async stop() {
        this.stopMetricsCollection();
        await this.gateway.stop();
        this.emit('manager_stopped');
    }
    /**
     * Broadcast instant signal (fast path - <1 second)
     *
     * This method is called by the FastPathSignalGenerator when
     * a cached scenario match is found.
     */
    broadcastInstantSignal(symbol, recommendation, processingTimeMs) {
        const startTime = Date.now();
        this.gateway.broadcastInstantSignal(symbol, recommendation, processingTimeMs, 'cache');
        // Track metrics
        this.metrics.signalsBroadcast++;
        this.trackLatency(Date.now() - startTime);
        this.emit('instant_signal_broadcast', {
            symbol,
            recommendation: recommendation.recommendation,
            confidence: recommendation.confidence,
            processingTimeMs,
            recipientCount: this.getSubscriberCount(symbol)
        });
    }
    /**
     * Broadcast comprehensive analysis (background path - <6 seconds)
     *
     * This method is called by the ComprehensiveAnalysisEngine when
     * detailed analysis is complete.
     */
    broadcastComprehensiveAnalysis(symbol, recommendation, previousRecommendation, analysisDetails) {
        const startTime = Date.now();
        this.gateway.broadcastComprehensiveAnalysis(symbol, recommendation, previousRecommendation, analysisDetails);
        // Track metrics
        this.metrics.analysisDelivered++;
        this.trackLatency(Date.now() - startTime);
        this.emit('comprehensive_analysis_broadcast', {
            symbol,
            recommendation: recommendation.recommendation,
            confidence: recommendation.confidence,
            confidenceImprovement: analysisDetails.confidenceImprovement,
            processingTimeMs: analysisDetails.processingTimeMs,
            recipientCount: this.getSubscriberCount(symbol)
        });
    }
    /**
     * Broadcast stream event for live activity feed
     */
    broadcastStreamEvent(event) {
        // For now, we'll emit this as an event that can be handled by other components
        // In a full implementation, this would be sent to users who have subscribed to stream events
        this.emit('stream_event', event);
    }
    /**
     * Update user subscription
     */
    updateUserSubscription(userId, subscription) {
        try {
            this.gateway.updateUserSubscription(userId, subscription);
            this.emit('subscription_updated', { userId, subscription });
        }
        catch (error) {
            this.errorCount++;
            this.emit('subscription_error', { userId, error });
        }
    }
    /**
     * Get current metrics
     */
    getMetrics() {
        const connectionStats = this.gateway.getConnectionStats();
        return {
            ...this.metrics,
            totalConnections: connectionStats.totalConnections,
            activeUsers: connectionStats.activeUsers,
            uptime: Date.now() - this.startTime.getTime(),
            errorRate: this.messageCount > 0 ? this.errorCount / this.messageCount : 0,
            averageLatency: this.latencyCount > 0 ? this.latencySum / this.latencyCount : 0
        };
    }
    /**
     * Get connection statistics
     */
    getConnectionStats() {
        return this.gateway.getConnectionStats();
    }
    /**
     * Get subscriber count for a symbol
     */
    getSubscriberCount(symbol) {
        const stats = this.gateway.getConnectionStats();
        return stats.subscriptionsBySymbol[symbol] || 0;
    }
    /**
     * Check if the manager is ready to broadcast signals
     */
    isReady() {
        const stats = this.gateway.getConnectionStats();
        return stats.totalConnections > 0;
    }
    /**
     * Setup gateway event handlers
     */
    setupGatewayEventHandlers() {
        this.gateway.on('server_started', (data) => {
            this.emit('gateway_started', data);
        });
        this.gateway.on('server_stopped', () => {
            this.emit('gateway_stopped');
        });
        this.gateway.on('user_connected', (data) => {
            this.emit('user_connected', data);
        });
        this.gateway.on('user_disconnected', (data) => {
            this.emit('user_disconnected', data);
        });
        this.gateway.on('subscription_updated', (data) => {
            this.emit('subscription_updated', data);
        });
        this.gateway.on('signal_broadcasted', (data) => {
            this.messageCount++;
            this.emit('signal_broadcasted', data);
        });
        this.gateway.on('analysis_broadcasted', (data) => {
            this.messageCount++;
            this.emit('analysis_broadcasted', data);
        });
        this.gateway.on('connection_error', (data) => {
            this.errorCount++;
            this.emit('connection_error', data);
        });
        this.gateway.on('send_error', (data) => {
            this.errorCount++;
            this.emit('send_error', data);
        });
    }
    /**
     * Start metrics collection
     */
    startMetricsCollection() {
        this.metricsTimer = setInterval(() => {
            this.updateMetrics();
            this.emit('metrics_updated', this.getMetrics());
        }, this.config.metricsInterval);
    }
    /**
     * Stop metrics collection
     */
    stopMetricsCollection() {
        if (this.metricsTimer) {
            clearInterval(this.metricsTimer);
            this.metricsTimer = null;
        }
    }
    /**
     * Update metrics
     */
    updateMetrics() {
        const now = Date.now();
        const intervalSeconds = this.config.metricsInterval / 1000;
        // Calculate messages per second
        const currentMessageCount = this.messageCount;
        this.metrics.messagesPerSecond = currentMessageCount / intervalSeconds;
        // Reset counters for next interval
        this.messageCount = 0;
    }
    /**
     * Track latency for metrics
     */
    trackLatency(latencyMs) {
        this.latencySum += latencyMs;
        this.latencyCount++;
        // Keep a rolling average (reset every 1000 measurements)
        if (this.latencyCount >= 1000) {
            this.latencySum = this.latencySum / 2;
            this.latencyCount = this.latencyCount / 2;
        }
    }
}
exports.WebSocketManager = WebSocketManager;
/**
 * Default configuration for WebSocket manager
 */
exports.DEFAULT_WEBSOCKET_CONFIG = {
    gateway: {
        port: 8080,
        heartbeatInterval: 30000, // 30 seconds
        connectionTimeout: 60000, // 60 seconds
        maxConnections: 1000,
        enableCompression: true
    },
    enableMetrics: true,
    metricsInterval: 10000 // 10 seconds
};
//# sourceMappingURL=WebSocketManager.js.map