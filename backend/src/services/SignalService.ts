import { injectable, inject } from 'inversify';
import { ISignalService, ISignalDataSource, IWebSocketServer, Signal } from '@stock-trading-assistant/common-utils';
import { TYPES } from '../di/types';

@injectable()
export class SignalService implements ISignalService {
  private isRunning = false;
  private subscribedStocks = new Set<string>();

  constructor(
    @inject(TYPES.DataSource) private dataSource: ISignalDataSource,
    @inject(TYPES.WebSocketServer) private webSocketServer: IWebSocketServer
  ) {
    this.setupEventHandlers();
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ SignalService is already running');
      return;
    }

    console.log('🚀 Starting SignalService...');
    
    try {
      // Start WebSocket server
      await this.webSocketServer.start(8080);
      
      // Connect to data source
      await this.dataSource.connect();
      
      this.isRunning = true;
      console.log('✅ SignalService started successfully');
      
    } catch (error) {
      console.error('❌ Failed to start SignalService:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      console.log('⚠️ SignalService is not running');
      return;
    }

    console.log('🛑 Stopping SignalService...');
    
    try {
      // Disconnect from data source
      await this.dataSource.disconnect();
      
      // Stop WebSocket server
      await this.webSocketServer.stop();
      
      this.isRunning = false;
      this.subscribedStocks.clear();
      console.log('✅ SignalService stopped successfully');
      
    } catch (error) {
      console.error('❌ Failed to stop SignalService:', error);
      throw error;
    }
  }

  async subscribeToStock(symbol: string): Promise<void> {
    const upperSymbol = symbol.toUpperCase();
    
    if (this.subscribedStocks.has(upperSymbol)) {
      console.log(`⚠️ Already subscribed to ${upperSymbol}`);
      return;
    }

    try {
      await this.dataSource.subscribe(upperSymbol);
      this.subscribedStocks.add(upperSymbol);
      console.log(`📡 Subscribed to ${upperSymbol} (${this.subscribedStocks.size} total)`);
    } catch (error) {
      console.error(`❌ Failed to subscribe to ${upperSymbol}:`, error);
      throw error;
    }
  }

  async unsubscribeFromStock(symbol: string): Promise<void> {
    const upperSymbol = symbol.toUpperCase();
    
    if (!this.subscribedStocks.has(upperSymbol)) {
      console.log(`⚠️ Not subscribed to ${upperSymbol}`);
      return;
    }

    try {
      await this.dataSource.unsubscribe(upperSymbol);
      this.subscribedStocks.delete(upperSymbol);
      console.log(`📡 Unsubscribed from ${upperSymbol} (${this.subscribedStocks.size} remaining)`);
    } catch (error) {
      console.error(`❌ Failed to unsubscribe from ${upperSymbol}:`, error);
      throw error;
    }
  }

  getConnectionStatus(): string {
    return this.dataSource.getConnectionStatus();
  }

  getSubscribedStocks(): string[] {
    return Array.from(this.subscribedStocks);
  }



  private setupEventHandlers(): void {
    console.log('🔧 Setting up event handlers...');
    
    // Handle signals from data source
    this.dataSource.onSignal((signal: Signal) => {
      console.log(`📊 Received signal: ${signal.symbol} ${signal.recommendation} (${Math.round(signal.confidence * 100)}%)`);
      
      // Broadcast signal to WebSocket clients subscribed to this symbol
      this.webSocketServer.broadcastToSubscribers(signal.symbol, {
        type: 'signal',
        data: signal
      });
    });
    
    console.log('✅ Signal callback registered with data source');

    // Handle data source connection status changes
    this.dataSource.onConnectionStatusChange((status: string) => {
      console.log(`🔌 Data source status: ${status}`);
      
      // Broadcast status to all WebSocket clients
      this.webSocketServer.broadcast({
        type: 'status',
        data: {
          dataSourceStatus: status,
          timestamp: new Date().toISOString()
        }
      });
    });

    // Handle WebSocket client subscriptions
    this.webSocketServer.onClientSubscribe(async (clientId: string, symbol: string) => {
      console.log(`👤 Client ${clientId} wants to subscribe to ${symbol}`);
      
      // Subscribe to the stock if we're not already subscribed
      if (!this.subscribedStocks.has(symbol)) {
        try {
          await this.subscribeToStock(symbol);
        } catch (error) {
          console.error(`❌ Failed to subscribe to ${symbol} for client ${clientId}:`, error);
        }
      }
    });

    // Handle WebSocket client unsubscriptions
    this.webSocketServer.onClientUnsubscribe(async (clientId: string, symbol: string) => {
      console.log(`👤 Client ${clientId} unsubscribed from ${symbol}`);
      
      // Check if any other clients are still subscribed to this symbol
      // For now, we'll keep the subscription active to avoid complexity
      // In a production system, you'd want to track per-client subscriptions
    });

    // Handle client connections
    this.webSocketServer.onClientConnect((clientId: string) => {
      console.log(`👋 New client connected: ${clientId} (${this.webSocketServer.getConnectedClients()} total)`);
    });

    // Handle client disconnections
    this.webSocketServer.onClientDisconnect((clientId: string) => {
      console.log(`👋 Client disconnected: ${clientId} (${this.webSocketServer.getConnectedClients()} remaining)`);
    });


  }
}