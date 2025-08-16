import { IUpcomingEventsService, UpcomingEvent, IUpcomingEventsServiceConfig } from '@stock-trading-assistant/common-utils';
export declare class BenzingaUpcomingEventsService implements IUpcomingEventsService {
    private connectionStatus;
    private config;
    constructor(config: IUpcomingEventsServiceConfig);
    getUpcomingEvents(symbol: string): Promise<UpcomingEvent[]>;
    getUpcomingEventsForSymbols(symbols: string[]): Promise<Map<string, UpcomingEvent[]>>;
    getUpcomingEventsInRange(startDate: Date, endDate: Date): Promise<UpcomingEvent[]>;
    getNextEvent(symbol: string): Promise<UpcomingEvent | null>;
    onEventUpdate?(callback: (event: UpcomingEvent) => void): void;
    getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'error';
}
//# sourceMappingURL=BenzingaUpcomingEventsService.d.ts.map