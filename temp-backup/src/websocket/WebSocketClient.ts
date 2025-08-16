import WebSocket from 'ws';
import { EventEmitter } from 'events';
import { WebSocketMessage, UserSubscription } from './WebSocketGateway';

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
export class WebSocketClient extends EventEmitter {
  private ws: WebSocket | null = null;
  private config: WebSocketClientConfig;
  private reconnectAttempts = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private isConnected = false;
  private isReconnecting = false;
  private subscription: Partial<UserSubscription> = {};

  constructor(config: WebSocketClientConfig) {
    super();
    this.config = config;
  }

  /**
   * Connect to the WebSocket gateway
   */
  public async connect(): Promise<void> {
    if (this.isConnected || this.isReconnecting) {
      return;
    }

    return new Promise((resolve, reject) => {
      const wsUrl = `${this.config.url}?userId=${encodeURIComponent(this.config.userId)}`;
      this.ws = new WebSocket(wsUrl);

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
          const message: WebSocketMessage = JSON.parse(data.toString());
          this.handleMessage(message);
        } catch (error) {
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
  public disconnect(): void {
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
  public subscribe(
    symbols: string[], 
    confidenceThreshold?: number, 
    preferences?: Partial<UserSubscription['preferences']>
  ): void {
    if (!this.isConnected) {
      throw new Error('Not connected to WebSocket gateway');
    }

    const subscriptionData: any = { symbols };
    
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
      } as UserSubscription['preferences'];
    }
  }

  /**
   * Unsubscribe from stock symbols
   */
  public unsubscribe(symbols: string[]): void {
    if (!this.isConnected) {
      throw new Error('Not connected to WebSocket gateway');
    }

    this.sendMessage({
      type: 'unsubscribe',
      data: { symbols }
    });

    // Update local subscription state
    if (this.subscription.symbols) {
      this.subscription.symbols = this.subscription.symbols.filter(
        symbol => !symbols.includes(symbol)
      );
    }
  }

  /**
   * Update user preferences
   */
  public updatePreferences(preferences: Partial<UserSubscription['preferences']>): void {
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
    } as UserSubscription['preferences'];
  }

  /**
   * Get current connection status
   */
  public getConnectionStatus(): {
    isConnected: boolean;
    isReconnecting: boolean;
    reconnectAttempts: number;
    subscription: Partial<UserSubscription>;
  } {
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
  private handleMessage(message: WebSocketMessage): void {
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
        this.emit('error', new Error((message.data as any).message));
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
  private handleDisconnection(code: number, reason: string): void {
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
  private attemptReconnection(): void {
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
          this.subscribe(
            this.subscription.symbols,
            this.subscription.confidenceThreshold,
            this.subscription.preferences
          );
        }
        
        this.emit('reconnected');
      } catch (error) {
        this.isReconnecting = false;
        this.emit('reconnection_failed', error);
        
        // Try again if we haven't exceeded max attempts
        if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
          this.attemptReconnection();
        } else {
          this.emit('reconnection_exhausted');
        }
      }
    }, delay);
  }

  /**
   * Send message to the gateway
   */
  private sendMessage(message: { type: string; data?: any }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }

    this.ws.send(JSON.stringify(message));
  }

  /**
   * Start heartbeat monitoring
   */
  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      this.sendMessage({ type: 'heartbeat' });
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
   * Stop reconnection attempts
   */
  private stopReconnection(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.isReconnecting = false;
  }
}