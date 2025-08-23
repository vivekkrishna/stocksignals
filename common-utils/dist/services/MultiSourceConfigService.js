"use strict";
/**
 * Multi-source configuration service implementation
 * Loads configuration from YAML file as single source of truth using deserializer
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
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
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
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MultiSourceConfigService = void 0;
const inversify_1 = require("inversify");
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
let MultiSourceConfigService = (() => {
    let _classDecorators = [(0, inversify_1.injectable)()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var MultiSourceConfigService = _classThis = class {
        constructor() {
            this.config = null;
            this.initialized = false;
        }
        /**
         * Initialize the service by loading configuration
         */
        async ensureInitialized() {
            if (!this.initialized) {
                this.config = await this.loadConfig();
                this.initialized = true;
                console.log('✅ MultiSourceConfigService initialized');
            }
        }
        /**
         * Load configuration using YAML deserializer or fallback
         */
        async loadConfig() {
            // Check if we're in Node.js environment
            if (typeof process !== 'undefined' && process.versions && process.versions.node) {
                try {
                    // Node.js environment - dynamically import and use YAML deserializer
                    const { YamlConfigDeserializer } = await Promise.resolve().then(() => __importStar(require('./YamlConfigDeserializer')));
                    return await YamlConfigDeserializer.deserialize();
                }
                catch (error) {
                    console.warn('⚠️ Failed to load from YAML, using fallback config:', error);
                    const { YamlConfigDeserializer } = await Promise.resolve().then(() => __importStar(require('./YamlConfigDeserializer')));
                    return YamlConfigDeserializer.getFallbackConfig();
                }
            }
            else {
                // Browser environment - use embedded fallback config
                console.log('🌐 Browser environment detected, using embedded fallback config');
                return await this.getEmbeddedFallbackConfig();
            }
        }
        /**
         * Get the loaded multi-source configuration
         */
        async getConfig() {
            await this.ensureInitialized();
            return this.config;
        }
        /**
         * Get list of configured stock symbols
         */
        async getConfiguredStocks() {
            const config = await this.getConfig();
            return Object.keys(config.streams);
        }
        /**
         * Get detailed stock information
         */
        async getStockInfo() {
            const config = await this.getConfig();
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
        async isStockConfigured(symbol) {
            const config = await this.getConfig();
            return symbol in config.streams;
        }
        /**
         * Get sources for a specific stock
         */
        async getStockSources(symbol) {
            const config = await this.getConfig();
            const stockConfig = config.streams[symbol];
            return stockConfig ? stockConfig.sources.map(s => s.name) : [];
        }
        /**
         * Reload configuration
         */
        async reloadConfig() {
            this.initialized = false;
            await this.ensureInitialized();
            console.log('🔄 Configuration reloaded');
        }
        /**
         * Get embedded fallback configuration for browser environment
         * Uses build-time generated config from YAML
         */
        async getEmbeddedFallbackConfig() {
            try {
                const { GENERATED_BROWSER_CONFIG } = await Promise.resolve().then(() => __importStar(require('../config/generated-browser-config')));
                return GENERATED_BROWSER_CONFIG;
            }
            catch (error) {
                console.error('❌ Failed to load generated browser config:', error);
                // Ultimate fallback with minimal config
                return {
                    streams: {
                        AAPL: {
                            name: "Apple Inc.",
                            sector: "Technology",
                            sources: [{ name: MultiSourceConfig_1.DataSourceName.BENZINGA }]
                        }
                    }
                };
            }
        }
    };
    __setFunctionName(_classThis, "MultiSourceConfigService");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        MultiSourceConfigService = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return MultiSourceConfigService = _classThis;
})();
exports.MultiSourceConfigService = MultiSourceConfigService;
//# sourceMappingURL=MultiSourceConfigService.js.map