import { IncomingMessage, ServerResponse } from 'http';
export interface UpcomingEvent {
    type: 'EARNINGS' | 'GUIDANCE' | 'DIVIDEND' | 'SPLIT' | 'FDA_APPROVAL' | 'CONFERENCE';
    date: string;
    description: string;
    importance: 'HIGH' | 'MEDIUM' | 'LOW';
}
export declare class ApiRoutes {
    handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void>;
    private handleGetUpcomingEvents;
    private handleHealthCheck;
    private getMockUpcomingEvents;
}
//# sourceMappingURL=routes.d.ts.map