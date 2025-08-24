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
  upcomingEvent?: {
    type: 'EARNINGS' | 'GUIDANCE' | 'DIVIDEND' | 'SPLIT' | 'FDA_APPROVAL' | 'CONFERENCE';
    date: string; // ISO string
    description: string;
    importance: 'HIGH' | 'MEDIUM' | 'LOW';
  };
}