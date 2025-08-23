"use strict";
/**
 * Configuration loader service with environment detection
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
exports.ConfigurationLoader = void 0;
const inversify_1 = require("inversify");
const MultiSourceConfig_1 = require("../interfaces/MultiSourceConfig");
let ConfigurationLoader = (() => {
    let _classDecorators = [(0, inversify_1.injectable)()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var ConfigurationLoader = _classThis = class {
        constructor(envDetector) {
            this.envDetector = envDetector;
        }
        /**
         * Load configuration from the appropriate source
         */
        async loadConfig() {
            const environment = this.envDetector.getEnvironment();
            console.log(`🔧 Loading configuration for environment: ${environment}`);
            if (environment === 'browser') {
                return this.loadBrowserConfig();
            }
            else if (environment === 'node') {
                return this.loadNodeConfig();
            }
            else {
                console.warn('⚠️ Unknown environment, falling back to browser config');
                return this.loadBrowserConfig();
            }
        }
        /**
         * Check if configuration can be reloaded dynamically
         */
        canReload() {
            return this.envDetector.isNode();
        }
        /**
         * Load configuration for browser environment (embedded)
         */
        loadBrowserConfig() {
            console.log('🌐 Loading browser-embedded configuration');
            // Embedded configuration for browser (matches YAML content)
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
        /**
         * Load configuration for Node.js environment (from YAML)
         */
        async loadNodeConfig() {
            console.log('🗂️ Loading configuration from YAML file');
            try {
                // Dynamic import to avoid bundling Node.js modules in browser
                const { loadMultiSourceConfig } = await Promise.resolve().then(() => __importStar(require('../config/yamlLoader')));
                return loadMultiSourceConfig();
            }
            catch (error) {
                console.error('❌ Failed to load YAML configuration:', error);
                console.log('🔄 Falling back to embedded configuration');
                return this.loadBrowserConfig();
            }
        }
    };
    __setFunctionName(_classThis, "ConfigurationLoader");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        ConfigurationLoader = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return ConfigurationLoader = _classThis;
})();
exports.ConfigurationLoader = ConfigurationLoader;
//# sourceMappingURL=ConfigurationLoader.js.map