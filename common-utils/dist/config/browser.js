"use strict";
/**
 * Browser-specific configuration entry point
 * This file is used by frontend applications and contains no Node.js dependencies
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_MULTI_SOURCE_CONFIG = void 0;
exports.getConfiguredStocks = getConfiguredStocks;
exports.getStockInfo = getStockInfo;
exports.isStockConfigured = isStockConfigured;
exports.getStockSources = getStockSources;
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
// Browser-compatible configuration (single source of truth from YAML, embedded for browser)
exports.DEFAULT_MULTI_SOURCE_CONFIG = {
    streams: {
        // Healthcare - UnitedHealth Group
        UNH: {
            name: "UnitedHealth Group",
            sector: "Healthcare",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // Technology - MongoDB
        MDB: {
            name: "MongoDB",
            sector: "Technology",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // Semiconductors - Marvell Technology
        MRVL: {
            name: "Marvell Technology",
            sector: "Semiconductors",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // Cloud/Data - Snowflake
        SNOW: {
            name: "Snowflake",
            sector: "Cloud/Data",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // High-activity stocks for testing
        AAPL: {
            name: "Apple Inc.",
            sector: "Technology",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        TSLA: {
            name: "Tesla Inc.",
            sector: "Automotive",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        NVDA: {
            name: "NVIDIA Corporation",
            sector: "Semiconductors",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        }
    }
};
/**
 * Get list of configured stock symbols
 */
function getConfiguredStocks(config = exports.DEFAULT_MULTI_SOURCE_CONFIG) {
    return Object.keys(config.streams);
}
/**
 * Get detailed stock information
 */
function getStockInfo(config = exports.DEFAULT_MULTI_SOURCE_CONFIG) {
    return Object.entries(config.streams).map(([symbol, stockConfig]) => ({
        symbol,
        name: stockConfig.name || `${symbol} Inc.`,
        sector: stockConfig.sector || 'Unknown',
        sources: stockConfig.sources.map(s => s.name)
    }));
}
/**
 * Check if a stock is configured
 */
function isStockConfigured(symbol, config = exports.DEFAULT_MULTI_SOURCE_CONFIG) {
    return symbol in config.streams;
}
/**
 * Get sources for a specific stock
 */
function getStockSources(symbol, config = exports.DEFAULT_MULTI_SOURCE_CONFIG) {
    const stockConfig = config.streams[symbol];
    return stockConfig ? stockConfig.sources.map(s => s.name) : [];
}
//# sourceMappingURL=browser.js.map