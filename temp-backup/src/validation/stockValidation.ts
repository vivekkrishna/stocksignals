import Joi from 'joi';
import { Stock, WatchlistEntry } from '../interfaces/Stock';

/**
 * Joi schema for Stock validation
 */
export const stockSchema = Joi.object<Stock>({
  symbol: Joi.string()
    .pattern(/^[A-Z]{1,5}$/)
    .required()
    .description('Stock ticker symbol (1-5 uppercase letters)'),
    
  companyName: Joi.string()
    .min(1)
    .max(200)
    .required()
    .description('Full company name'),
    
  sector: Joi.string()
    .min(1)
    .max(100)
    .required()
    .description('Industry sector classification'),
    
  marketCap: Joi.number()
    .positive()
    .required()
    .description('Market capitalization in USD'),
    
  avgVolume: Joi.number()
    .positive()
    .required()
    .description('Average daily trading volume'),
    
  volatility: Joi.number()
    .min(0)
    .max(5)
    .required()
    .description('Historical volatility (0-5 range)'),
    
  lastUpdated: Joi.date()
    .required()
    .description('Last update timestamp'),
    
  currentPrice: Joi.number()
    .positive()
    .optional()
    .description('Current stock price'),
    
  exchange: Joi.string()
    .valid('NYSE', 'NASDAQ', 'AMEX', 'OTC')
    .optional()
    .description('Stock exchange'),
    
  currency: Joi.string()
    .length(3)
    .uppercase()
    .default('USD')
    .optional()
    .description('Currency code (ISO 4217)'),
    
  isActive: Joi.boolean()
    .default(true)
    .optional()
    .description('Whether stock is actively monitored')
});

/**
 * Joi schema for WatchlistEntry validation
 */
export const watchlistEntrySchema = Joi.object<WatchlistEntry>({
  stock: stockSchema.required(),
  
  importance: Joi.number()
    .integer()
    .min(1)
    .max(10)
    .required()
    .description('User-defined importance level (1-10)'),
    
  addedAt: Joi.date()
    .required()
    .description('When stock was added to watchlist'),
    
  alertThresholds: Joi.object({
    priceAbove: Joi.number().positive().optional(),
    priceBelow: Joi.number().positive().optional(),
    volumeAbove: Joi.number().positive().optional(),
    confidenceAbove: Joi.number().min(0).max(1).optional()
  }).optional(),
  
  notes: Joi.string()
    .max(1000)
    .optional()
    .description('Custom notes'),
    
  tags: Joi.array()
    .items(Joi.string().max(50))
    .max(10)
    .optional()
    .description('Custom tags')
});

/**
 * Validate a Stock object
 */
export function validateStock(stock: unknown): { isValid: boolean; error?: string; value?: Stock } {
  const result = stockSchema.validate(stock, { abortEarly: false });
  
  if (result.error) {
    return {
      isValid: false,
      error: result.error.details.map(d => d.message).join('; ')
    };
  }
  
  return {
    isValid: true,
    value: result.value
  };
}

/**
 * Validate a WatchlistEntry object
 */
export function validateWatchlistEntry(entry: unknown): { isValid: boolean; error?: string; value?: WatchlistEntry } {
  const result = watchlistEntrySchema.validate(entry, { abortEarly: false });
  
  if (result.error) {
    return {
      isValid: false,
      error: result.error.details.map(d => d.message).join('; ')
    };
  }
  
  return {
    isValid: true,
    value: result.value
  };
}

/**
 * Validate stock symbol format
 */
export function validateStockSymbol(symbol: string): boolean {
  return /^[A-Z]{1,5}$/.test(symbol);
}

/**
 * Sanitize stock symbol (convert to uppercase, trim)
 */
export function sanitizeStockSymbol(symbol: string): string {
  return symbol.trim().toUpperCase();
}