import { ISignalService, ISignalDataSource, IWebSocketServer } from '@stock-trading-assistant/common-utils';
export declare class SignalService implements ISignalService {
    private dataSource;
    private webSocketServer;
    private isRunning;
    private subscribedStocks;
    constructor(dataSource: ISignalDataSource, webSocketServer: IWebSocketServer);
    start(): Promise<void>;
    stop(): Promise<void>;
    subscribeToStock(symbol: string): Promise<void>;
    unsubscribeFromStock(symbol: string): Promise<void>;
    getConnectionStatus(): string;
    getSubscribedStocks(): string[];
    private setupEventHandlers;
}
//# sourceMappingURL=SignalService.d.ts.map