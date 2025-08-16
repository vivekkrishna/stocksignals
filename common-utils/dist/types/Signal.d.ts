export interface Signal {
    symbol: string;
    recommendation: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reasoning: string;
    timestamp: string;
    type?: 'INSTANT' | 'COMPREHENSIVE';
    source?: string;
    price?: number;
    change?: number;
    changePercent?: number;
}
export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'reconnecting';
export interface WebSocketMessage {
    type: 'signal' | 'status' | 'error';
    data: any;
}
//# sourceMappingURL=Signal.d.ts.map