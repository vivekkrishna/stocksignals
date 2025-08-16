import { injectable } from 'inversify';
import WebSocket from 'ws';
import { IWebSocketServer, IWebSocketServerConfig } from '@stock-trading-assistant/common-utils';

interface ClientConnection {
  id: string;
  ws: WebSocket;
  subscribedSymbols: Set<string>;
  lastHeartbeat: number;
}

@injectable()
export class WebSocketServerImpl implements IWebSocketServer {
  private server?: WebSocket.Server;
  private clients: Map<string, ClientConnection> = new Map();
  private heartbeatInterval?: NodeJS.Timeout;
  private config: IWebSocketServerConfig;
  
  // Event callbacks
  private onClientConnectCallback?: (clientId: string) => void;
  private onClientDisconnectCallback?: (clientId: string) => void;
  private onClientSubscribeCallback?: (clientId: string, symbol: string) => void;
  private onClientUnsubscribeCallback?: (clientId: string, symbol: string) => void;

  constructor(config: IWebSocketServerConfig) {
    this.config = config;
  }

  async start(port: number, httpServer?: any): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // If httpServer is provided, attach to it; otherwise create standalone
        this.server = httpServer 
          ? new WebSocket.Server({ 
              server: httpServer,
              maxPayload: 16 * 1024, // 16KB max message size
            })
          : new WebSocket.Server({ 
              port: port || this.config.port,
              maxPayload: 16 * 1024, // 16KB max message size
            });

        this.server.on('connection', (ws: WebSocket, request) => {
          this.handleClientConnection(ws, request);
        });

        this.server.on('listening', () => {
          console.log(`🚀 WebSocket server started on port ${port || this.config.port}`);
          this.startHeartbeat();
          resolve();
        });

        this.server.on('error', (error) => {
          console.error('❌ WebSocket server error:', error);
          reject(error);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.heartbeatInterval) {
        clearInterval(this.heartbeatInterval);
        this.heartbeatInterval = undefined;
      }

      // Close all client connections
      this.clients.forEach((client) => {
        client.ws.close();
      });
      this.clients.clear();

      if (this.server) {
        this.server.close(() => {
          console.log('🛑 WebSocket server stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  broadcast(message: any): void {
    const messageStr = JSON.stringify(message);
    this.clients.forEach((client) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(messageStr);
        } catch (error) {
          console.warn('⚠️ Failed to send broadcast message to client:', client.id, error);
        }
      }
    });
  }

  broadcastToSubscribers(symbol: string, message: any): void {
    const messageStr = JSON.stringify(message);
    this.clients.forEach((client) => {
      if (client.subscribedSymbols.has(symbol) && client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(messageStr);
        } catch (error) {
          console.warn(`⚠️ Failed to send ${symbol} message to client:`, client.id, error);
        }
      }
    });
  }

  getConnectedClients(): number {
    return this.clients.size;
  }

  onClientConnect(callback: (clientId: string) => void): void {
    this.onClientConnectCallback = callback;
  }

  onClientDisconnect(callback: (clientId: string) => void): void {
    this.onClientDisconnectCallback = callback;
  }

  onClientSubscribe(callback: (clientId: string, symbol: string) => void): void {
    this.onClientSubscribeCallback = callback;
  }

  onClientUnsubscribe(callback: (clientId: string, symbol: string) => void): void {
    this.onClientUnsubscribeCallback = callback;
  }

  private sendToClient(clientId: string, message: any): void {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(JSON.stringify(message));
      } catch (error) {
        console.warn(`⚠️ Failed to send message to client ${clientId}:`, error);
      }
    }
  }

  private handleClientConnection(ws: WebSocket, request: any): void {
    const clientId = this.generateClientId();
    const client: ClientConnection = {
      id: clientId,
      ws,
      subscribedSymbols: new Set(),
      lastHeartbeat: Date.now()
    };

    this.clients.set(clientId, client);
    console.log(`👋 Client connected: ${clientId} (${this.clients.size} total)`);

    // Send welcome message
    this.sendToClient(clientId, {
      type: 'status',
      data: {
        message: 'Connected to Stock Trading Assistant',
        clientId,
        timestamp: new Date().toISOString()
      }
    });

    // Handle incoming messages
    ws.on('message', (data: WebSocket.Data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleClientMessage(clientId, message);
      } catch (error) {
        console.warn(`⚠️ Invalid message from client ${clientId}:`, error);
        this.sendToClient(clientId, {
          type: 'error',
          data: { message: 'Invalid message format' }
        });
      }
    });

    // Handle client disconnect
    ws.on('close', () => {
      console.log(`👋 Client disconnected: ${clientId}`);
      this.clients.delete(clientId);
      this.onClientDisconnectCallback?.(clientId);
    });

    // Handle WebSocket errors
    ws.on('error', (error) => {
      console.warn(`⚠️ WebSocket error for client ${clientId}:`, error);
    });

    // Handle pong responses (for heartbeat)
    ws.on('pong', () => {
      const client = this.clients.get(clientId);
      if (client) {
        client.lastHeartbeat = Date.now();
      }
    });

    this.onClientConnectCallback?.(clientId);
  }

  private handleClientMessage(clientId: string, message: any): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'subscribe':
        if (message.symbol && typeof message.symbol === 'string') {
          client.subscribedSymbols.add(message.symbol.toUpperCase());
          console.log(`📡 Client ${clientId} subscribed to ${message.symbol}`);
          this.onClientSubscribeCallback?.(clientId, message.symbol.toUpperCase());
          
          this.sendToClient(clientId, {
            type: 'status',
            data: { 
              message: `Subscribed to ${message.symbol}`,
              symbol: message.symbol.toUpperCase()
            }
          });
        }
        break;

      case 'unsubscribe':
        if (message.symbol && typeof message.symbol === 'string') {
          client.subscribedSymbols.delete(message.symbol.toUpperCase());
          console.log(`📡 Client ${clientId} unsubscribed from ${message.symbol}`);
          this.onClientUnsubscribeCallback?.(clientId, message.symbol.toUpperCase());
          
          this.sendToClient(clientId, {
            type: 'status',
            data: { 
              message: `Unsubscribed from ${message.symbol}`,
              symbol: message.symbol.toUpperCase()
            }
          });
        }
        break;

      case 'ping':
        this.sendToClient(clientId, {
          type: 'pong',
          data: { timestamp: new Date().toISOString() }
        });
        break;

      default:
        console.warn(`⚠️ Unknown message type from client ${clientId}:`, message.type);
        this.sendToClient(clientId, {
          type: 'error',
          data: { message: `Unknown message type: ${message.type}` }
        });
    }
  }



  private startHeartbeat(): void {
    const interval = this.config.heartbeatInterval || 30000;
    
    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      const timeout = interval * 2; // Allow 2x heartbeat interval before considering dead
      
      this.clients.forEach((client, clientId) => {
        if (client.ws.readyState === WebSocket.OPEN) {
          // Send ping
          client.ws.ping();
          
          // Check if client is still alive
          if (now - client.lastHeartbeat > timeout) {
            console.log(`💀 Client ${clientId} timed out, closing connection`);
            client.ws.close();
          }
        } else {
          // Clean up dead connections
          this.clients.delete(clientId);
        }
      });
    }, interval);
  }

  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}