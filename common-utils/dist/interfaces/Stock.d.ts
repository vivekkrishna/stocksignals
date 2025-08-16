/**
 * Stock entity interface representing a tradeable security
 */
export interface Stock {
    /** Stock ticker symbol (e.g., 'AAPL', 'GOOGL') */
    symbol: string;
    /** Full company name */
    companyName: string;
    /** Industry sector classification */
    sector: string;
    /** Market capitalization in USD */
    marketCap: number;
    /** Average daily trading volume (shares) */
    avgVolume: number;
    /** Historical volatility measure (annualized) */
    volatility: number;
    /** Last time this stock data was updated */
    lastUpdated: Date;
    /** Current stock price (optional, may be fetched separately) */
    currentPrice?: number;
    /** Exchange where the stock is traded */
    exchange?: string;
    /** Currency of the stock price */
    currency?: string;
    /** Whether the stock is actively monitored */
    isActive?: boolean;
}
/**
 * Stock watchlist entry with user-specific settings
 */
export interface WatchlistEntry {
    /** Reference to the stock */
    stock: Stock;
    /** User-defined importance level (1-10) */
    importance: number;
    /** When this stock was added to the watchlist */
    addedAt: Date;
    /** Custom alert thresholds */
    alertThresholds?: {
        priceAbove?: number;
        priceBelow?: number;
        volumeAbove?: number;
        confidenceAbove?: number;
    };
    /** Custom notes or tags */
    notes?: string;
    tags?: string[];
}
//# sourceMappingURL=Stock.d.ts.map