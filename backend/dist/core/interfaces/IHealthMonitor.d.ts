import { HealthStatus } from '../../../shared/types/health';
export interface IHealthMonitor {
    startMonitoring(): void;
    stopMonitoring(): void;
    getHealthStatus(): HealthStatus;
    performHealthCheck(): Promise<boolean>;
    onHealthChange(callback: (status: HealthStatus) => void): void;
}
export interface IMetricsCollector {
    recordConnectionAttempt(): void;
    recordSuccessfulConnection(): void;
    recordFailedConnection(): void;
    recordDataPoint(symbol: string, priority: string): void;
    getMetrics(): ConnectionMetrics;
    resetMetrics(): void;
}
export interface ConnectionMetrics {
    connectionAttempts: number;
    successfulConnections: number;
    failedConnections: number;
    lastConnectionAttempt?: Date;
    lastSuccessfulConnection?: Date;
    uptime: number;
    dataPointsReceived: number;
    recentDataPoints: number;
    focusStockDataPoints: number;
    generalStockDataPoints: number;
    fallbackAttempts: number;
}
//# sourceMappingURL=IHealthMonitor.d.ts.map