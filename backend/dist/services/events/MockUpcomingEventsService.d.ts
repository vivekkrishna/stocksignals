import { IUpcomingEventsService, UpcomingEvent, IUpcomingEventsServiceConfig } from '@stock-trading-assistant/common-utils';
export declare class MockUpcomingEventsService implements IUpcomingEventsService {
    private connectionStatus;
    private config;
    private mockEvents;
    constructor(config: IUpcomingEventsServiceConfig);
    getUpcomingEvents(symbol: string): Promise<UpcomingEvent[]>;
    getUpcomingEventsForSymbols(symbols: string[]): Promise<Map<string, UpcomingEvent[]>>;
    getUpcomingEventsInRange(startDate: Date, endDate: Date): Promise<UpcomingEvent[]>;
    getNextEvent(symbol: string): Promise<UpcomingEvent | null>;
    getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'error';
    private initializeMockData;
}
//# sourceMappingURL=MockUpcomingEventsService.d.ts.map