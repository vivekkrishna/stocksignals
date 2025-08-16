import { WebSocketServer, WebSocket } from 'ws';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { Recommendation } from '../interfaces/Recommendation';
import { StreamEvent } from '../interfaces/StreamEvent';

/**
 * WebSocket message types for real-time communication
 */
export type WebSocketMessageType = 
  | 'instant_signal'
  | 'comprehensive_analysis'
  | 'connection_status'
  | 'subscription_update'
  | 'heartbeat'
  | 'error';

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
export class WebSocketGateway extends EventEmitter {
  private server: WebSocketServer;
  private sessions: Map<string, UserSession> = new Map();
  private userSessions: Map<string, Set<string>> = new Map(); // userId -> sessionIds
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private config: WebSocketGatewayConfig;
  private isRunning = false;

  constructor(config: WebSocketGatewayConfig) {
    super();
    this.config = config;
    this.server = new WebSocketServer({
      port: config.port,
      perMessageDeflate: config.enableCompression
    });

    this.setupServerEventHandlers();
  }

  /**
   * Start the WebSocket gateway server
   */
  public async start(): Promise<void> {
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
  public async stop(): Promise<void> {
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
  public broadcastInstantSignal(
    symbol: string, 
    recommendation: Recommendation,
    processingTimeMs: number,
    source: 'cache' | 'fast_analysis' = 'cache'
  ): void {
    const message: InstantSignalMessage = {
      id: uuidv4(),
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
  public broadcastComprehensiveAnalysis(
    symbol: string,
    recommendation: Recommendation,
    previousRecommendation: Recommendation | undefined,
    analysisDetails: {
      processingTimeMs: number;
      dataSourcesUsed: string[];
      confidenceImprovement: number;
    }
  ): void {
    const message: ComprehensiveAnalysisMessage = {
      id: uuidv4(),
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
  public updateUserSubscription(userId: string, subscription: Partial<UserSubscription>): void {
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
          id: uuidv4(),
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
  public getConnectionStats(): {
    totalConnections: number;
    activeUsers: number;
    subscriptionsBySymbol: Record<string, number>;
  } {
    const subscriptionsBySymbol: Record<string, number> = {};
    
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
  private setupServerEventHandlers(): void {
    this.server.on('connection', (ws, request) => {
      this.handleNewConnection(ws, request);
    });
  }

  /**
   * Handle new WebSocket connection
   */
  private handleNewConnection(ws: WebSocket, request: any): void {
    // Check connection limits
    if (this.sessions.size >= this.config.maxConnections) {
      ws.close(1013, 'Server at capacity');
      return;
    }

    // Extract user ID from query parameters or headers
    const url = new URL(request.url || '', `http://${request.headers.host}`);
    const userId = url.searchParams.get('userId') || 'anonymous';

    // Create new session
    const session: UserSession = {
      id: uuidv4(),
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
    this.userSessions.get(userId)!.add(session.id);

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
  private setupWebSocketHandlers(session: UserSession): void {
    const { websocket } = session;

    websocket.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleClientMessage(session, message);
      } catch (error) {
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
  private handleClientMessage(session: UserSession, message: any): void {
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
  private handleSubscription(session: UserSession, data: any): void {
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
      id: uuidv4(),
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
  private handleUnsubscription(session: UserSession, data: any): void {
    const { symbols } = data;
    
    if (symbols && Array.isArray(symbols)) {
      session.subscription.symbols = session.subscription.symbols.filter(
        symbol => !symbols.includes(symbol)
      );
    }

    this.sendToSession(session, {
      id: uuidv4(),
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
  private handleHeartbeat(session: UserSession): void {
    session.lastHeartbeat = new Date();
    session.isAlive = true;
    
    this.sendToSession(session, {
      id: uuidv4(),
      type: 'heartbeat',
      timestamp: new Date(),
      data: { status: 'alive' }
    });
  }

  /**
   * Handle preferences update
   */
  private handlePreferencesUpdate(session: UserSession, data: any): void {
    if (data && typeof data === 'object') {
      session.subscription.preferences = { ...session.subscription.preferences, ...data };
      
      this.sendToSession(session, {
        id: uuidv4(),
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
  private handleConnectionClose(session: UserSession, code: number, reason: string): void {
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
  private sendConnectionStatus(
    session: UserSession, 
    status: 'connected' | 'disconnected' | 'reconnecting' | 'error',
    message?: string
  ): void {
    const statusMessage: ConnectionStatusMessage = {
      id: uuidv4(),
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
  private sendError(session: UserSession, message: string): void {
    this.sendToSession(session, {
      id: uuidv4(),
      type: 'error',
      timestamp: new Date(),
      data: { message }
    });
  }

  /**
   * Send message to specific session
   */
  private sendToSession(session: UserSession, message: WebSocketMessage): void {
    if (session.websocket.readyState === WebSocket.OPEN) {
      try {
        session.websocket.send(JSON.stringify(message));
      } catch (error) {
        this.emit('send_error', { sessionId: session.id, error });
      }
    }
  }

  /**
   * Broadcast message to subscribers of a symbol
   */
  private broadcastToSubscribers(
    symbol: string, 
    message: WebSocketMessage,
    filter?: (session: UserSession) => boolean
  ): void {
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
  private getSubscriberCount(symbol: string): number {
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
  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      this.performHeartbeat();
    }, this.config.heartbeatInterval);
  }

  /**
   * Stop heartbeat monitoring
   */
  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /**
   * Perform heartbeat check on all connections
   */
  private performHeartbeat(): void {
    const now = new Date();
    const deadSessions: string[] = [];

    for (const [sessionId, session] of this.sessions.entries()) {
      const timeSinceLastHeartbeat = now.getTime() - session.lastHeartbeat.getTime();
      
      if (timeSinceLastHeartbeat > this.config.connectionTimeout) {
        // Connection is dead
        deadSessions.push(sessionId);
      } else if (!session.isAlive) {
        // Mark as dead and close
        deadSessions.push(sessionId);
      } else {
        // Send ping
        session.isAlive = false;
        if (session.websocket.readyState === WebSocket.OPEN) {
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