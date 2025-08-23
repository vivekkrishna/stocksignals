"use strict";
/**
 * AUTO-GENERATED FILE - DO NOT EDIT MANUALLY
 * Generated from: common-utils/config/multi-source-streams.yaml
 * Generated at: 2025-08-16T23:31:52.618Z
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GENERATED_BROWSER_CONFIG = void 0;
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
exports.GENERATED_BROWSER_CONFIG = {
    streams: {
        UNH: {
            name: "UnitedHealth Group",
            sector: "Healthcare",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        MDB: {
            name: "MongoDB",
            sector: "Technology",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        MRVL: {
            name: "Marvell Technology",
            sector: "Semiconductors",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
        SNOW: {
            name: "Snowflake",
            sector: "Cloud/Data",
            sources: [
                { name: MultiSourceConfig_1.DataSourceName.BENZINGA },
                { name: MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE }
            ]
        },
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
//# sourceMappingURL=generated-browser-config.js.map