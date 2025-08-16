import { EventEmitter } from 'events';
import { IFocusStockManager } from '../../../core/interfaces/IFocusStockManager';
import { StockPriority, FocusStockConfig } from '../../../../shared/types/stock';
export declare class FocusStockManager extends EventEmitter implements IFocusStockManager {
    private readonly config;
    private readonly focusStocks;
    private readonly generalStocks;
    constructor(config: {
        focusStockConfig: FocusStockConfig;
    });
    addFocusStocks(symbols: string[]): void;
    removeFocusStocks(symbols: string[]): void;
    getFocusStocks(): string[];
    getStockPriority(symbol: string): StockPriority;
    categorizeStocks(symbols: string[]): Map<StockPriority, string[]>;
    private initializeFocusStocks;
}
//# sourceMappingURL=FocusStockManager.d.ts.map