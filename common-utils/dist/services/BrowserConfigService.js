"use strict";
/**
 * Browser-specific configuration service
 * Uses embedded configuration that matches YAML file
 */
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
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserConfigService = void 0;
const inversify_1 = require("inversify");
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
let BrowserConfigService = (() => {
    let _classDecorators = [(0, inversify_1.injectable)()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var BrowserConfigService = _classThis = class {
        constructor() {
            // Embedded configuration that matches the YAML file exactly
            this.config = {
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
            console.log('🌐 BrowserConfigService initialized with embedded config');
        }
        /**
         * Get the multi-source configuration
         */
        async getConfig() {
            return this.config;
        }
        /**
         * Get list of configured stock symbols
         */
        async getConfiguredStocks() {
            return Object.keys(this.config.streams);
        }
        /**
         * Get detailed stock information
         */
        async getStockInfo() {
            return Object.entries(this.config.streams).map(([symbol, stockConfig]) => ({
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
            return symbol in this.config.streams;
        }
        /**
         * Get sources for a specific stock
         */
        async getStockSources(symbol) {
            const stockConfig = this.config.streams[symbol];
            return stockConfig ? stockConfig.sources.map(s => s.name) : [];
        }
        /**
         * Reload configuration (no-op for browser)
         */
        async reloadConfig() {
            console.log('🔄 Configuration reload not supported in browser environment');
        }
    };
    __setFunctionName(_classThis, "BrowserConfigService");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        BrowserConfigService = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return BrowserConfigService = _classThis;
})();
exports.BrowserConfigService = BrowserConfigService;
//# sourceMappingURL=BrowserConfigService.js.map