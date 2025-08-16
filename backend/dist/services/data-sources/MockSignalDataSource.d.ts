import { ISignalDataSource, ISignalDataSourceConfig, Signal } from '@stock-trading-assistant/common-utils';
export declare class MockSignalDataSource implements ISignalDataSource {
    private connectionStatus;
    private subscribedSymbols;
    private signalCallback?;
    private statusCallback?;
    private intervalId?;
    private config;
    constructor(config: ISignalDataSourceConfig);
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    subscribe(symbol: string): Promise<void>;
    unsubscribe(symbol: string): Promise<void>;
    getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'reconnecting';
    onSignal(callback: (signal: Signal) => void): void;
    onConnectionStatusChange(callback: (status: string) => void): void;
    getCurrentPrice(symbol: string): Promise<number | null>;
    private startMockSignalGeneration;
    private generateMockSignal;
}
//# sourceMappingURL=MockSignalDataSource.d.ts.map