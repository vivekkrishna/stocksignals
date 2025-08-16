"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.watchlistEntrySchema = exports.stockSchema = void 0;
exports.validateStock = validateStock;
exports.validateWatchlistEntry = validateWatchlistEntry;
exports.validateStockSymbol = validateStockSymbol;
exports.sanitizeStockSymbol = sanitizeStockSymbol;
const joi_1 = __importDefault(require("joi"));
/**
 * Joi schema for Stock validation
 */
exports.stockSchema = joi_1.default.object({
    symbol: joi_1.default.string()
        .pattern(/^[A-Z]{1,5}$/)
        .required()
        .description('Stock ticker symbol (1-5 uppercase letters)'),
    companyName: joi_1.default.string()
        .min(1)
        .max(200)
        .required()
        .description('Full company name'),
    sector: joi_1.default.string()
        .min(1)
        .max(100)
        .required()
        .description('Industry sector classification'),
    marketCap: joi_1.default.number()
        .positive()
        .required()
        .description('Market capitalization in USD'),
    avgVolume: joi_1.default.number()
        .positive()
        .required()
        .description('Average daily trading volume'),
    volatility: joi_1.default.number()
        .min(0)
        .max(5)
        .required()
        .description('Historical volatility (0-5 range)'),
    lastUpdated: joi_1.default.date()
        .required()
        .description('Last update timestamp'),
    currentPrice: joi_1.default.number()
        .positive()
        .optional()
        .description('Current stock price'),
    exchange: joi_1.default.string()
        .valid('NYSE', 'NASDAQ', 'AMEX', 'OTC')
        .optional()
        .description('Stock exchange'),
    currency: joi_1.default.string()
        .length(3)
        .uppercase()
        .default('USD')
        .optional()
        .description('Currency code (ISO 4217)'),
    isActive: joi_1.default.boolean()
        .default(true)
        .optional()
        .description('Whether stock is actively monitored')
});
/**
 * Joi schema for WatchlistEntry validation
 */
exports.watchlistEntrySchema = joi_1.default.object({
    stock: exports.stockSchema.required(),
    importance: joi_1.default.number()
        .integer()
        .min(1)
        .max(10)
        .required()
        .description('User-defined importance level (1-10)'),
    addedAt: joi_1.default.date()
        .required()
        .description('When stock was added to watchlist'),
    alertThresholds: joi_1.default.object({
        priceAbove: joi_1.default.number().positive().optional(),
        priceBelow: joi_1.default.number().positive().optional(),
        volumeAbove: joi_1.default.number().positive().optional(),
        confidenceAbove: joi_1.default.number().min(0).max(1).optional()
    }).optional(),
    notes: joi_1.default.string()
        .max(1000)
        .optional()
        .description('Custom notes'),
    tags: joi_1.default.array()
        .items(joi_1.default.string().max(50))
        .max(10)
        .optional()
        .description('Custom tags')
});
/**
 * Validate a Stock object
 */
function validateStock(stock) {
    const result = exports.stockSchema.validate(stock, { abortEarly: false });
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
function validateWatchlistEntry(entry) {
    const result = exports.watchlistEntrySchema.validate(entry, { abortEarly: false });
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
function validateStockSymbol(symbol) {
    return /^[A-Z]{1,5}$/.test(symbol);
}
/**
 * Sanitize stock symbol (convert to uppercase, trim)
 */
function sanitizeStockSymbol(symbol) {
    return symbol.trim().toUpperCase();
}
//# sourceMappingURL=stockValidation.js.map