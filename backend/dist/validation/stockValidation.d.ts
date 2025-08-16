import { Stock, WatchlistEntry } from '../interfaces/Stock';
/**
 * Joi schema for Stock validation
 */
export declare const stockSchema: any;
/**
 * Joi schema for WatchlistEntry validation
 */
export declare const watchlistEntrySchema: any;
/**
 * Validate a Stock object
 */
export declare function validateStock(stock: unknown): {
    isValid: boolean;
    error?: string;
    value?: Stock;
};
/**
 * Validate a WatchlistEntry object
 */
export declare function validateWatchlistEntry(entry: unknown): {
    isValid: boolean;
    error?: string;
    value?: WatchlistEntry;
};
/**
 * Validate stock symbol format
 */
export declare function validateStockSymbol(symbol: string): boolean;
/**
 * Sanitize stock symbol (convert to uppercase, trim)
 */
export declare function sanitizeStockSymbol(symbol: string): string;
//# sourceMappingURL=stockValidation.d.ts.map