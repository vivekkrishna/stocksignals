import { inject, injectable } from 'inversify';

import { IConnectionManager, IConnectionStrategy } from '../../../core/interfaces/IConnectionManager';
import { IHealthMonitor, IMetricsCollector } from '../../../core/interfaces/IHealthMonitor';
import { ConnectionMethod, ConnectionState, ConnectionConfig } from '../../../../shared/types/connection';
import { TYPES } from '../../../di/types';

@injectable()
export class ConnectionManager implements IConnectionManager {
  private connectionState = ConnectionState.DISCONNECTED;
  private currentStrategy?: IConnectionStrategy;
  private readonly strategies = new Map<ConnectionMethod, IConnectionStrategy>();

  constructor(
    @inject(TYPES.HealthMonitor) private readonly healthMonitor: IHealthMonitor,
    @inject(TYPES.MetricsCollector) private readonly metricsCollector: IMetricsCollector,
    @inject(TYPES.ConnectionConfig) private readonly config: ConnectionConfig
  ) {}

  addStrategy(method: ConnectionMethod, strategy: IConnectionStrategy): void {
    this.strategies.set(method, strategy);
  }

  async connect(): Promise<void> {
    if (this.connectionState === ConnectionState.CONNECTING || 
        this.connectionState === ConnectionState.CONNECTED) {
      return;
    }

    this.connectionState = ConnectionState.CONNECTING;
    this.metricsCollector.recordConnectionAttempt();

    for (const method of this.config.connectionMethodOrder) {
      const strategy = this.strategies.get(method);
      if (!strategy) continue;

      try {
        await this.connectWithStrategy(strategy);
        this.currentStrategy = strategy;
        this.connectionState = ConnectionState.CONNECTED;
        this.metricsCollector.recordSuccessfulConnection();
        this.healthMonitor.startMonitoring();
        return;
      } catch (error) {
        console.warn(`Connection method ${method} failed:`, error);
        continue;
      }
    }

    this.connectionState = ConnectionState.FAILED;
    this.metricsCollector.recordFailedConnection();
    throw new Error('All connection methods failed');
  }

  async disconnect(): Promise<void> {
    this.connectionState = ConnectionState.DISCONNECTED;
    this.healthMonitor.stopMonitoring();
    
    if (this.currentStrategy) {
      await this.currentStrategy.disconnect();
      this.currentStrategy = undefined;
    }
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  getCurrentMethod(): ConnectionMethod {
    return this.currentStrategy?.getMethod() ?? ConnectionMethod.HTTP_POLLING;
  }

  async switchToFallback(): Promise<void> {
    const currentMethod = this.getCurrentMethod();
    const currentIndex = this.config.connectionMethodOrder.indexOf(currentMethod);
    
    if (currentIndex < this.config.connectionMethodOrder.length - 1) {
      const nextMethod = this.config.connectionMethodOrder[currentIndex + 1];
      const nextStrategy = this.strategies.get(nextMethod);
      
      if (nextStrategy) {
        await this.currentStrategy?.disconnect();
        await this.connectWithStrategy(nextStrategy);
        this.currentStrategy = nextStrategy;
      }
    }
  }

  private async connectWithStrategy(strategy: IConnectionStrategy): Promise<void> {
    const config = this.getConfigForStrategy(strategy.getMethod());
    await strategy.connect(config);
  }

  private getConfigForStrategy(method: ConnectionMethod): any {
    switch (method) {
      case ConnectionMethod.WEBSOCKET:
        return this.config.webSocketConfig;
      case ConnectionMethod.SSE:
        return this.config.sseConfig;
      default:
        return {};
    }
  }
}