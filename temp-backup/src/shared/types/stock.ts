export enum StockPriority {
  FOCUS = 'focus',
  GENERAL = 'general',
}

export interface FocusStockConfig {
  symbols: string[];
  connectionPoolSize: number;
  priorityWeight: number;
}

export interface StockSubscription {
  symbol: string;
  priority: StockPriority;
  connectionId?: string;
}