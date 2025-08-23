"use strict";
/**
 * YAML Configuration Deserializer
 * Directly deserializes common-utils/config/multi-source-streams.yaml to MultiSourceConfig
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.YamlConfigDeserializer = void 0;
// Dynamic imports to avoid bundling Node.js modules in browser
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
class YamlConfigDeserializer {
    /**
     * Deserialize YAML file to MultiSourceConfig
     */
    static async deserialize() {
        try {
            // Check if we're in Node.js environment
            if (typeof process === 'undefined' || !process.versions || !process.versions.node) {
                throw new Error('YAML loading only supported in Node.js environment');
            }
            // Dynamic imports to avoid bundling in browser
            const fs = await Promise.resolve().then(() => __importStar(require('fs')));
            const path = await Promise.resolve().then(() => __importStar(require('path')));
            const yaml = await Promise.resolve().then(() => __importStar(require('js-yaml')));
            const yamlPath = path.join(__dirname, '../../config/multi-source-streams.yaml');
            // Check if file exists
            if (!fs.existsSync(yamlPath)) {
                throw new Error(`YAML file not found: ${yamlPath}`);
            }
            // Read and parse YAML
            const fileContents = fs.readFileSync(yamlPath, 'utf8');
            const yamlData = yaml.load(fileContents);
            // Validate structure
            if (!yamlData || !yamlData.streams) {
                throw new Error('Invalid YAML structure: missing streams');
            }
            // Transform to MultiSourceConfig
            const config = {
                streams: {}
            };
            for (const [symbol, streamData] of Object.entries(yamlData.streams)) {
                const typedStreamData = streamData;
                if (!typedStreamData.sources || !Array.isArray(typedStreamData.sources)) {
                    console.warn(`⚠️ Invalid sources for ${symbol}, skipping`);
                    continue;
                }
                config.streams[symbol] = {
                    name: typedStreamData.name,
                    sector: typedStreamData.sector,
                    sources: typedStreamData.sources.map((source) => ({
                        name: this.mapSourceName(source.name)
                    }))
                };
            }
            console.log(`✅ Deserialized YAML config: ${Object.keys(config.streams).length} stocks`);
            return config;
        }
        catch (error) {
            console.error('❌ Failed to deserialize YAML config:', error);
            throw error;
        }
    }
    /**
     * Map YAML source names to DataSourceName enum
     */
    static mapSourceName(sourceName) {
        const sourceMap = {
            'benzinga': MultiSourceConfig_1.DataSourceName.BENZINGA,
            'alpha_vantage': MultiSourceConfig_1.DataSourceName.ALPHA_VANTAGE,
            'financial_modeling_prep': MultiSourceConfig_1.DataSourceName.FINANCIAL_MODELING_PREP,
            'seeking_alpha': MultiSourceConfig_1.DataSourceName.SEEKING_ALPHA,
            'reuters': MultiSourceConfig_1.DataSourceName.REUTERS
        };
        const mapped = sourceMap[sourceName];
        if (!mapped) {
            console.warn(`⚠️ Unknown source name: ${sourceName}, using as-is`);
            return sourceName;
        }
        return mapped;
    }
    /**
     * Get fallback configuration for browser environments
     * This matches the YAML file content exactly
     */
    static getFallbackConfig() {
        console.log('🌐 Using fallback configuration for browser environment');
        // Full configuration that matches the YAML file
        return {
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
    }
}
exports.YamlConfigDeserializer = YamlConfigDeserializer;
//# sourceMappingURL=YamlConfigDeserializer.js.map