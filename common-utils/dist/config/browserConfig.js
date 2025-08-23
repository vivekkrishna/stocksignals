"use strict";
/**
 * Browser-compatible configuration loader
 * This file contains the configuration data that would normally be loaded from YAML
 * but is embedded for browser compatibility
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BROWSER_MULTI_SOURCE_CONFIG = void 0;
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
// Configuration data extracted from multi-source-streams.yaml
// This is the single source of truth, manually synchronized with the YAML file
exports.BROWSER_MULTI_SOURCE_CONFIG = {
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
//# sourceMappingURL=browserConfig.js.map