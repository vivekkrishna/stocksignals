export interface UpcomingEvent {
    symbol: string;
    type: 'EARNINGS' | 'GUIDANCE' | 'DIVIDEND' | 'SPLIT' | 'FDA_APPROVAL' | 'CONFERENCE';
    date: string;
    description: string;
    importance: 'HIGH' | 'MEDIUM' | 'LOW';
    source?: string;
    details?: {
        expectedEPS?: number;
        previousEPS?: number;
        consensusEstimate?: number;
        timeOfDay?: 'PRE_MARKET' | 'AFTER_MARKET' | 'DURING_MARKET';
        webcastUrl?: string;
    };
}
export interface IUpcomingEventsService {
    /**
     * Get upcoming events for a specific symbol
     */
    getUpcomingEvents(symbol: string): Promise<UpcomingEvent[]>;
    /**
     * Get upcoming events for multiple symbols
     */
    getUpcomingEventsForSymbols(symbols: string[]): Promise<Map<string, UpcomingEvent[]>>;
    /**
     * Get all upcoming events within a date range
     */
    getUpcomingEventsInRange(startDate: Date, endDate: Date): Promise<UpcomingEvent[]>;
    /**
     * Get the next upcoming event for a symbol
     */
    getNextEvent(symbol: string): Promise<UpcomingEvent | null>;
    /**
     * Subscribe to event updates (for real-time implementations)
     */
    onEventUpdate?(callback: (event: UpcomingEvent) => void): void;
    /**
     * Get connection status
     */
    getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'error';
}
export interface IUpcomingEventsServiceConfig {
    mode: 'mock' | 'real';
    apiKey?: string;
    refreshInterval?: number;
    enableRealTimeUpdates?: boolean;
    focusSymbols?: string[];
}
//# sourceMappingURL=IUpcomingEventsService.d.ts.map