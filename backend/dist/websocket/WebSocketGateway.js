"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketGateway = void 0;
const ws_1 = require("ws");
const events_1 = require("events");
const uuid_1 = require("uuid");
/**
 * WebSocket Gateway for real-time user notifications
 *
 * Provides bidirectional communication between the trading system and users,
 * supporting personalized signal delivery, subscription management, and
 * connection health monitoring.
 */
class WebSocketGateway extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.sessions = new Map();
        this.userSessions = new Map(); // userId -> sessionIds
        this.heartbeatTimer = null;
        this.isRunning = false;
        this.config = config;
        this.server = new ws_1.WebSocketServer({
            port: config.port,
            perMessageDeflate: config.enableCompression
        });
        this.setupServerEventHandlers();
    }
    /**
     * Start the WebSocket gateway server
     */
    async start() {
        if (this.isRunning) {
            throw new Error('WebSocket gateway is already running');
        }
        return new Promise((resolve, reject) => {
            this.server.on('listening', () => {
                this.isRunning = true;
                this.startHeartbeat();
                this.emit('server_started', { port: this.config.port });
                resolve();
            });
            this.server.on('error', (error) => {
                this.emit('server_error', error);
                reject(error);
            });
        });
    }
    /**
     * Stop the WebSocket gateway server
     */
    async stop() {
        if (!this.isRunning) {
            return;
        }
        this.stopHeartbeat();
        // Close all active connections
        for (const session of this.sessions.values()) {
            session.websocket.close(1000, 'Server shutting down');
        }
        return new Promise((resolve) => {
            this.server.close(() => {
                this.isRunning = false;
                this.sessions.clear();
                this.userSessions.clear();
                this.emit('server_stopped');
                resolve();
            });
        });
    }
    /**
     * Broadcast instant signal to subscribed users
     */
    broadcastInstantSignal(symbol, recommendation, processingTimeMs, source = 'cache') {
        const message = {
            id: (0, uuid_1.v4)(),
            type: 'instant_signal',
            timestamp: new Date(),
            data: {
                symbol,
                recommendation,
                processingTimeMs,
                source
            }
        };
        this.broadcastToSubscribers(symbol, message, (session) => {
            return session.subscription.preferences.instantSignals &&
                recommendation.confidence >= session.subscription.confidenceThreshold;
        });
        this.emit('signal_broadcasted', {
            type: 'instant_signal',
            symbol,
            recipientCount: this.getSubscriberCount(symbol)
        });
    }
    /**
     * Broadcast comprehensive analysis to subscribed users
     */
    broadcastComprehensiveAnalysis(symbol, recommendation, previousRecommendation, analysisDetails) {
        const message = {
            id: (0, uuid_1.v4)(),
            type: 'comprehensive_analysis',
            timestamp: new Date(),
            data: {
                symbol,
                recommendation,
                previousRecommendation,
                analysisDetails
            }
        };
        this.broadcastToSubscribers(symbol, message, (session) => {
            return session.subscription.preferences.comprehensiveAnalysis &&
                recommendation.confidence >= session.subscription.confidenceThreshold;
        });
        this.emit('analysis_broadcasted', {
            type: 'comprehensive_analysis',
            symbol,
            recipientCount: this.getSubscriberCount(symbol)
        });
    }
    /**
     * Update user subscription
     */
    updateUserSubscription(userId, subscription) {
        const sessionIds = this.userSessions.get(userId);
        if (!sessionIds) {
            throw new Error(`No active sessions found for user ${userId}`);
        }
        for (const sessionId of sessionIds) {
            const session = this.sessions.get(sessionId);
            if (session) {
                session.subscription = { ...session.subscription, ...subscription };
                // Send subscription update confirmation
                this.sendToSession(session, {
                    id: (0, uuid_1.v4)(),
                    type: 'subscription_update',
                    timestamp: new Date(),
                    data: {
                        status: 'updated',
                        subscription: session.subscription
                    }
                });
            }
        }
        this.emit('subscription_updated', { userId, subscription });
    }
    /**
     * Get current connection statistics
     */
    getConnectionStats() {
        const subscriptionsBySymbol = {};
        for (const session of this.sessions.values()) {
            for (const symbol of session.subscription.symbols) {
                subscriptionsBySymbol[symbol] = (subscriptionsBySymbol[symbol] || 0) + 1;
            }
        }
        return {
            totalConnections: this.sessions.size,
            activeUsers: this.userSessions.size,
            subscriptionsBySymbol
        };
    }
    /**
     * Setup WebSocket server event handlers
     */
    setupServerEventHandlers() {
        this.server.on('connection', (ws, request) => {
            this.handleNewConnection(ws, request);
        });
    }
    /**
     * Handle new WebSocket connection
     */
    handleNewConnection(ws, request) {
        // Check connection limits
        if (this.sessions.size >= this.config.maxConnections) {
            ws.close(1013, 'Server at capacity');
            return;
        }
        // Extract user ID from query parameters or headers
        const url = new URL(request.url || '', `http://${request.headers.host}`);
        const userId = url.searchParams.get('userId') || 'anonymous';
        // Create new session
        const session = {
            id: (0, uuid_1.v4)(),
            userId,
            websocket: ws,
            subscription: {
                userId,
                symbols: [], // Will be set by client
                confidenceThreshold: 0.7, // Default threshold
                messageTypes: ['instant_signal', 'comprehensive_analysis'],
                preferences: {
                    instantSignals: true,
                    comprehensiveAnalysis: true,
                    streamEvents: false
                }
            },
            lastHeartbeat: new Date(),
            connectionTime: new Date(),
            isAlive: true
        };
        // Store session
        this.sessions.set(session.id, session);
        // Track user sessions
        if (!this.userSessions.has(userId)) {
            this.userSessions.set(userId, new Set());
        }
        this.userSessions.get(userId).add(session.id);
        // Setup WebSocket event handlers
        this.setupWebSocketHandlers(session);
        // Send connection confirmation
        this.sendConnectionStatus(session, 'connected', 'Successfully connected to trading signals');
        this.emit('user_connected', {
            sessionId: session.id,
            userId,
            totalConnections: this.sessions.size
        });
    }
    /**
     * Setup individual WebSocket connection handlers
     */
    setupWebSocketHandlers(session) {
        const { websocket } = session;
        websocket.on('message', (data) => {
            try {
                const message = JSON.parse(data.toString());
                this.handleClientMessage(session, message);
            }
            catch (error) {
                this.sendError(session, 'Invalid message format');
            }
        });
        websocket.on('pong', () => {
            session.isAlive = true;
            session.lastHeartbeat = new Date();
        });
        websocket.on('close', (code, reason) => {
            this.handleConnectionClose(session, code, reason.toString());
        });
        websocket.on('error', (error) => {
            this.emit('connection_error', { sessionId: session.id, error });
            this.handleConnectionClose(session, 1011, 'Connection error');
        });
    }
    /**
     * Handle messages from clients
     */
    handleClientMessage(session, message) {
        switch (message.type) {
            case 'subscribe':
                this.handleSubscription(session, message.data);
                break;
            case 'unsubscribe':
                this.handleUnsubscription(session, message.data);
                break;
            case 'heartbeat':
                this.handleHeartbeat(session);
                break;
            case 'update_preferences':
                this.handlePreferencesUpdate(session, message.data);
                break;
            default:
                this.sendError(session, `Unknown message type: ${message.type}`);
        }
    }
    /**
     * Handle subscription requests
     */
    handleSubscription(session, data) {
        const { symbols, confidenceThreshold, preferences } = data;
        if (symbols && Array.isArray(symbols)) {
            session.subscription.symbols = [...new Set([...session.subscription.symbols, ...symbols])];
        }
        if (typeof confidenceThreshold === 'number') {
            session.subscription.confidenceThreshold = Math.max(0, Math.min(1, confidenceThreshold));
        }
        if (preferences && typeof preferences === 'object') {
            session.subscription.preferences = { ...session.subscription.preferences, ...preferences };
        }
        this.sendToSession(session, {
            id: (0, uuid_1.v4)(),
            type: 'subscription_update',
            timestamp: new Date(),
            data: {
                status: 'subscribed',
                subscription: session.subscription
            }
        });
        this.emit('subscription_changed', {
            sessionId: session.id,
            userId: session.userId,
            symbols: session.subscription.symbols
        });
    }
    /**
     * Handle unsubscription requests
     */
    handleUnsubscription(session, data) {
        const { symbols } = data;
        if (symbols && Array.isArray(symbols)) {
            session.subscription.symbols = session.subscription.symbols.filter(symbol => !symbols.includes(symbol));
        }
        this.sendToSession(session, {
            id: (0, uuid_1.v4)(),
            type: 'subscription_update',
            timestamp: new Date(),
            data: {
                status: 'unsubscribed',
                subscription: session.subscription
            }
        });
    }
    /**
     * Handle heartbeat from client
     */
    handleHeartbeat(session) {
        session.lastHeartbeat = new Date();
        session.isAlive = true;
        this.sendToSession(session, {
            id: (0, uuid_1.v4)(),
            type: 'heartbeat',
            timestamp: new Date(),
            data: { status: 'alive' }
        });
    }
    /**
     * Handle preferences update
     */
    handlePreferencesUpdate(session, data) {
        if (data && typeof data === 'object') {
            session.subscription.preferences = { ...session.subscription.preferences, ...data };
            this.sendToSession(session, {
                id: (0, uuid_1.v4)(),
                type: 'subscription_update',
                timestamp: new Date(),
                data: {
                    status: 'preferences_updated',
                    subscription: session.subscription
                }
            });
        }
    }
    /**
     * Handle connection close
     */
    handleConnectionClose(session, code, reason) {
        // Remove from sessions
        this.sessions.delete(session.id);
        // Remove from user sessions
        const userSessionIds = this.userSessions.get(session.userId);
        if (userSessionIds) {
            userSessionIds.delete(session.id);
            if (userSessionIds.size === 0) {
                this.userSessions.delete(session.userId);
            }
        }
        this.emit('user_disconnected', {
            sessionId: session.id,
            userId: session.userId,
            code,
            reason,
            totalConnections: this.sessions.size
        });
    }
    /**
     * Send connection status message
     */
    sendConnectionStatus(session, status, message) {
        const statusMessage = {
            id: (0, uuid_1.v4)(),
            type: 'connection_status',
            timestamp: new Date(),
            data: {
                status,
                message,
                serverTime: new Date()
            }
        };
        this.sendToSession(session, statusMessage);
    }
    /**
     * Send error message to session
     */
    sendError(session, message) {
        this.sendToSession(session, {
            id: (0, uuid_1.v4)(),
            type: 'error',
            timestamp: new Date(),
            data: { message }
        });
    }
    /**
     * Send message to specific session
     */
    sendToSession(session, message) {
        if (session.websocket.readyState === ws_1.WebSocket.OPEN) {
            try {
                session.websocket.send(JSON.stringify(message));
            }
            catch (error) {
                this.emit('send_error', { sessionId: session.id, error });
            }
        }
    }
    /**
     * Broadcast message to subscribers of a symbol
     */
    broadcastToSubscribers(symbol, message, filter) {
        for (const session of this.sessions.values()) {
            if (session.subscription.symbols.includes(symbol)) {
                if (!filter || filter(session)) {
                    this.sendToSession(session, message);
                }
            }
        }
    }
    /**
     * Get subscriber count for a symbol
     */
    getSubscriberCount(symbol) {
        let count = 0;
        for (const session of this.sessions.values()) {
            if (session.subscription.symbols.includes(symbol)) {
                count++;
            }
        }
        return count;
    }
    /**
     * Start heartbeat monitoring
     */
    startHeartbeat() {
        this.heartbeatTimer = setInterval(() => {
            this.performHeartbeat();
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
     * Perform heartbeat check on all connections
     */
    performHeartbeat() {
        const now = new Date();
        const deadSessions = [];
        for (const [sessionId, session] of this.sessions.entries()) {
            const timeSinceLastHeartbeat = now.getTime() - session.lastHeartbeat.getTime();
            if (timeSinceLastHeartbeat > this.config.connectionTimeout) {
                // Connection is dead
                deadSessions.push(sessionId);
            }
            else if (!session.isAlive) {
                // Mark as dead and close
                deadSessions.push(sessionId);
            }
            else {
                // Send ping
                session.isAlive = false;
                if (session.websocket.readyState === ws_1.WebSocket.OPEN) {
                    session.websocket.ping();
                }
            }
        }
        // Clean up dead sessions
        for (const sessionId of deadSessions) {
            const session = this.sessions.get(sessionId);
            if (session) {
                session.websocket.terminate();
                this.handleConnectionClose(session, 1001, 'Connection timeout');
            }
        }
    }
}
exports.WebSocketGateway = WebSocketGateway;
//# sourceMappingURL=WebSocketGateway.js.map