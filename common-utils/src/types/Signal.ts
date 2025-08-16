export interface Signal {
  symbol: string;
  recommendation: 'BUY' | 'SELL' | 'HOLD';
  confidence: number; // 0.0 to 1.0
  reasoning: string;
  timestamp: string; // ISO string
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