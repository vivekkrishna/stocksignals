import { StockPriority } from '../../../shared/types/stock';
export interface IFocusStockManager {
    addFocusStocks(symbols: string[]): void;
    removeFocusStocks(symbols: string[]): void;
    getFocusStocks(): string[];
    getStockPriority(symbol: string): StockPriority;
    categorizeStocks(symbols: string[]): Map<StockPriority, string[]>;
}
export interface IConnectionPoolManager {
    allocateConnection(symbol: string, priority: StockPriority): Promise<string>;
    releaseConnection(connectionId: string): void;
    getPoolSize(priority: StockPriority): number;
    optimizeResources(): void;
}
//# sourceMappingURL=IFocusStockManager.d.ts.map