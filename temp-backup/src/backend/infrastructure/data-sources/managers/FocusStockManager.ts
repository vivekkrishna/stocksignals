import { injectable, inject } from 'inversify';
import { EventEmitter } from 'events';

import { IFocusStockManager } from '../../../core/interfaces/IFocusStockManager';
import { StockPriority, FocusStockConfig } from '../../../../shared/types/stock';
import { TYPES } from '../../../di/types';

@injectable()
export class FocusStockManager extends EventEmitter implements IFocusStockManager {
  private readonly focusStocks = new Set<string>();
  private readonly generalStocks = new Set<string>();

  constructor(
    @inject(TYPES.DataSourceConfig) private readonly config: { focusStockConfig: FocusStockConfig }
  ) {
    super();
    this.initializeFocusStocks();
  }

  addFocusStocks(symbols: string[]): void {
    const previousSize = this.focusStocks.size;
    
    symbols.forEach(symbol => {
      this.focusStocks.add(symbol);
      this.generalStocks.delete(symbol);
    });

    if (this.focusStocks.size !== previousSize) {
      this.emit('focusStocksUpdated', { focusStocks: Array.from(this.focusStocks) });
    }
  }

  removeFocusStocks(symbols: string[]): void {
    const previousSize = this.focusStocks.size;
    
    symbols.forEach(symbol => {
      this.focusStocks.delete(symbol);
    });

    if (this.focusStocks.size !== previousSize) {
      this.emit('focusStocksUpdated', { focusStocks: Array.from(this.focusStocks) });
    }
  }

  getFocusStocks(): string[] {
    return Array.from(this.focusStocks);
  }

  getStockPriority(symbol: string): StockPriority {
    return this.focusStocks.has(symbol) ? StockPriority.FOCUS : StockPriority.GENERAL;
  }

  categorizeStocks(symbols: string[]): Map<StockPriority, string[]> {
    const categorized = new Map<StockPriority, string[]>();
    categorized.set(StockPriority.FOCUS, []);
    categorized.set(StockPriority.GENERAL, []);

    symbols.forEach(symbol => {
      const priority = this.getStockPriority(symbol);
      categorized.get(priority)?.push(symbol);
      
      if (priority === StockPriority.GENERAL) {
        this.generalStocks.add(symbol);
      }
    });

    return categorized;
  }

  private initializeFocusStocks(): void {
    if (this.config.focusStockConfig.symbols.length > 0) {
      this.config.focusStockConfig.symbols.forEach(symbol => {
        this.focusStocks.add(symbol);
      });
    }
  }
}