import { EventEmitter } from 'events';
import { WebSocketGateway, WebSocketGatewayConfig } from './WebSocketGateway';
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
export class WebSocketManager extends EventEmitter {
  private gateway: WebSocketGateway;
  private config: WebSocketManagerConfig;
  private metrics: WebSocketMetrics;
  private metricsTimer: NodeJS.Timeout | null = null;
  private startTime: Date;
  private messageCount = 0;
  private errorCount = 0;
  private latencySum = 0;
  private latencyCount = 0;

  constructor(config: WebSocketManagerConfig) {
    super();
    this.config = config;
    this.gateway = new WebSocketGateway(config.gateway);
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
  public async start(): Promise<void> {
    await this.gateway.start();
    
    if (this.config.enableMetrics) {
      this.startMetricsCollection();
    }

    this.emit('manager_started');
  }

  /**
   * Stop the WebSocket manager
   */
  public async stop(): Promise<void> {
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
  public broadcastInstantSignal(
    symbol: string,
    recommendation: Recommendation,
    processingTimeMs: number
  ): void {
    const startTime = Date.now();
    
    this.gateway.broadcastInstantSignal(
      symbol,
      recommendation,
      processingTimeMs,
      'cache'
    );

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
    const startTime = Date.now();
    
    this.gateway.broadcastComprehensiveAnalysis(
      symbol,
      recommendation,
      previousRecommendation,
      analysisDetails
    );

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
  public broadcastStreamEvent(event: StreamEvent): void {
    // For now, we'll emit this as an event that can be handled by other components
    // In a full implementation, this would be sent to users who have subscribed to stream events
    this.emit('stream_event', event);
  }

  /**
   * Update user subscription
   */
  public updateUserSubscription(userId: string, subscription: any): void {
    try {
      this.gateway.updateUserSubscription(userId, subscription);
      this.emit('subscription_updated', { userId, subscription });
    } catch (error) {
      this.errorCount++;
      this.emit('subscription_error', { userId, error });
    }
  }

  /**
   * Get current metrics
   */
  public getMetrics(): WebSocketMetrics {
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
  public getConnectionStats(): {
    totalConnections: number;
    activeUsers: number;
    subscriptionsBySymbol: Record<string, number>;
  } {
    return this.gateway.getConnectionStats();
  }

  /**
   * Get subscriber count for a symbol
   */
  public getSubscriberCount(symbol: string): number {
    const stats = this.gateway.getConnectionStats();
    return stats.subscriptionsBySymbol[symbol] || 0;
  }

  /**
   * Check if the manager is ready to broadcast signals
   */
  public isReady(): boolean {
    const stats = this.gateway.getConnectionStats();
    return stats.totalConnections > 0;
  }

  /**
   * Setup gateway event handlers
   */
  private setupGatewayEventHandlers(): void {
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
  private startMetricsCollection(): void {
    this.metricsTimer = setInterval(() => {
      this.updateMetrics();
      this.emit('metrics_updated', this.getMetrics());
    }, this.config.metricsInterval);
  }

  /**
   * Stop metrics collection
   */
  private stopMetricsCollection(): void {
    if (this.metricsTimer) {
      clearInterval(this.metricsTimer);
      this.metricsTimer = null;
    }
  }

  /**
   * Update metrics
   */
  private updateMetrics(): void {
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
  private trackLatency(latencyMs: number): void {
    this.latencySum += latencyMs;
    this.latencyCount++;
    
    // Keep a rolling average (reset every 1000 measurements)
    if (this.latencyCount >= 1000) {
      this.latencySum = this.latencySum / 2;
      this.latencyCount = this.latencyCount / 2;
    }
  }
}

/**
 * Default configuration for WebSocket manager
 */
export const DEFAULT_WEBSOCKET_CONFIG: WebSocketManagerConfig = {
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