import { ConnectionMethod, ConnectionState } from '../../../shared/types/connection';
export interface IConnectionManager {
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    getConnectionState(): ConnectionState;
    getCurrentMethod(): ConnectionMethod;
    switchToFallback(): Promise<void>;
}
export interface IConnectionStrategy {
    connect(config: unknown): Promise<void>;
    disconnect(): Promise<void>;
    isHealthy(): Promise<boolean>;
    getMethod(): ConnectionMethod;
}
//# sourceMappingURL=IConnectionManager.d.ts.map