import { IConnectionManager, IConnectionStrategy } from '../../../core/interfaces/IConnectionManager';
import { IHealthMonitor, IMetricsCollector } from '../../../core/interfaces/IHealthMonitor';
import { ConnectionMethod, ConnectionState, ConnectionConfig } from '../../../../shared/types/connection';
export declare class ConnectionManager implements IConnectionManager {
    private readonly healthMonitor;
    private readonly metricsCollector;
    private readonly config;
    private connectionState;
    private currentStrategy?;
    private readonly strategies;
    constructor(healthMonitor: IHealthMonitor, metricsCollector: IMetricsCollector, config: ConnectionConfig);
    addStrategy(method: ConnectionMethod, strategy: IConnectionStrategy): void;
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    getConnectionState(): ConnectionState;
    getCurrentMethod(): ConnectionMethod;
    switchToFallback(): Promise<void>;
    private connectWithStrategy;
    private getConfigForStrategy;
}
//# sourceMappingURL=ConnectionManager.d.ts.map