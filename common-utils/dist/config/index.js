"use strict";
/**
 * Shared configuration utilities for Stock Trading Assistant
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.STOCK_METADATA = exports.DEFAULT_MULTI_SOURCE_CONFIG = void 0;
exports.getConfiguredStocks = getConfiguredStocks;
exports.getStockInfo = getStockInfo;
exports.isStockConfigured = isStockConfigured;
exports.getStockSources = getStockSources;
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
// Default multi-source configuration
exports.DEFAULT_MULTI_SOURCE_CONFIG = {
    streams: {
        // Healthcare - UnitedHealth Group
        UNH: {
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // Technology - MongoDB
        MDB: {
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // Semiconductors - Marvell Technology
        MRVL: {
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        // Cloud/Data - Snowflake
        SNOW: {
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
exports.STOCK_METADATA = {
    UNH: {
        name: 'UnitedHealth Group',
        sector: 'Healthcare'
    },
    MDB: {
        name: 'MongoDB',
        sector: 'Technology'
    },
    MRVL: {
        name: 'Marvell Technology',
        sector: 'Semiconductors'
    },
    SNOW: {
        name: 'Snowflake',
        sector: 'Cloud/Data'
    }
};
/**
 * Get detailed stock information
 */
function getStockInfo(config = exports.DEFAULT_MULTI_SOURCE_CONFIG) {
    return Object.entries(config.streams).map(([symbol, stockConfig]) => ({
        symbol,
        name: exports.STOCK_METADATA[symbol]?.name || symbol,
        sector: exports.STOCK_METADATA[symbol]?.sector || 'Unknown',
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
//# sourceMappingURL=index.js.map