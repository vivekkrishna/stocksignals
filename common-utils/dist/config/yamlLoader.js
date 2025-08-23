"use strict";
/**
 * YAML configuration loader for multi-source streams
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
exports.loadMultiSourceConfig = loadMultiSourceConfig;
const yaml = __importStar(require("js-yaml"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * Load multi-source configuration from YAML file
 */
function loadMultiSourceConfig(yamlPath) {
    // Default path relative to common-utils package
    const defaultPath = path.join(__dirname, '../../config/multi-source-streams.yaml');
    const configPath = yamlPath || defaultPath;
    try {
        // Check if file exists
        if (!fs.existsSync(configPath)) {
            console.warn(`⚠️ YAML config file not found at ${configPath}, using fallback config`);
            return getFallbackConfig();
        }
        // Read and parse YAML file
        const fileContents = fs.readFileSync(configPath, 'utf8');
        const yamlConfig = yaml.load(fileContents);
        // Validate and transform the YAML structure
        if (!yamlConfig || !yamlConfig.streams) {
            console.warn('⚠️ Invalid YAML structure, using fallback config');
            return getFallbackConfig();
        }
        // Transform YAML structure to MultiSourceConfig format
        const config = {
            streams: {}
        };
        for (const [symbol, streamConfig] of Object.entries(yamlConfig.streams)) {
            const typedStreamConfig = streamConfig;
            if (typedStreamConfig.sources && Array.isArray(typedStreamConfig.sources)) {
                config.streams[symbol] = {
                    name: typedStreamConfig.name,
                    sector: typedStreamConfig.sector,
                    sources: typedStreamConfig.sources.map((source) => ({
                        name: source.name
                    }))
                };
            }
        }
        console.log(`✅ Loaded multi-source config from ${configPath}`);
        console.log(`📊 Configured stocks: ${Object.keys(config.streams).join(', ')}`);
        return config;
    }
    catch (error) {
        console.error(`❌ Failed to load YAML config from ${configPath}:`, error);
        console.log('🔄 Using fallback configuration');
        return getFallbackConfig();
    }
}
/**
 * Fallback configuration if YAML loading fails
 */
function getFallbackConfig() {
    return {
        streams: {
            UNH: {
                sources: [
                    { name: 'benzinga' },
                    { name: 'alpha_vantage' }
                ]
            },
            MDB: {
                sources: [
                    { name: 'benzinga' },
                    { name: 'alpha_vantage' }
                ]
            },
            MRVL: {
                sources: [
                    { name: 'benzinga' },
                    { name: 'alpha_vantage' }
                ]
            },
            SNOW: {
                sources: [
                    { name: 'benzinga' },
                    { name: 'alpha_vantage' }
                ]
            }
        }
    };
}
//# sourceMappingURL=yamlLoader.js.map