"use strict";
/**
 * Shared dependency injection container for common-utils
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
exports.commonContainer = void 0;
exports.createCommonContainer = createCommonContainer;
exports.getMultiSourceConfigService = getMultiSourceConfigService;
exports.getConfiguredStocks = getConfiguredStocks;
exports.getStockInfo = getStockInfo;
exports.getMultiSourceConfig = getMultiSourceConfig;
const inversify_1 = require("inversify");
require("reflect-metadata");
const types_1 = require("./types");
// Service implementations
const MultiSourceConfigService_1 = require("../services/MultiSourceConfigService");
/**
 * Create and configure the shared common-utils DI container
 */
function createCommonContainer() {
    const container = new inversify_1.Container();
    // Configuration services
    container.bind(types_1.COMMON_TYPES.MultiSourceConfigService)
        .to(MultiSourceConfigService_1.MultiSourceConfigService)
        .inSingletonScope();
    return container;
}
/**
 * Default shared container instance
 */
exports.commonContainer = createCommonContainer();
/**
 * Convenience function to get the multi-source config service
 */
function getMultiSourceConfigService() {
    return exports.commonContainer.get(types_1.COMMON_TYPES.MultiSourceConfigService);
}
/**
 * Environment detection
 */
function isBrowserEnvironment() {
    return typeof globalThis.window !== 'undefined' && typeof globalThis.document !== 'undefined';
}
/**
 * Convenience function to get configured stocks
 */
async function getConfiguredStocks() {
    if (isBrowserEnvironment()) {
        const { getBrowserConfiguredStocks } = await Promise.resolve().then(() => __importStar(require('./browserContainer')));
        return getBrowserConfiguredStocks();
    }
    else {
        const configService = getMultiSourceConfigService();
        return await configService.getConfiguredStocks();
    }
}
/**
 * Convenience function to get stock info
 */
async function getStockInfo() {
    if (isBrowserEnvironment()) {
        const { getBrowserStockInfo } = await Promise.resolve().then(() => __importStar(require('./browserContainer')));
        return getBrowserStockInfo();
    }
    else {
        const configService = getMultiSourceConfigService();
        return await configService.getStockInfo();
    }
}
/**
 * Convenience function to get multi-source config
 */
async function getMultiSourceConfig() {
    if (isBrowserEnvironment()) {
        const { getBrowserMultiSourceConfig } = await Promise.resolve().then(() => __importStar(require('./browserContainer')));
        return getBrowserMultiSourceConfig();
    }
    else {
        const configService = getMultiSourceConfigService();
        return await configService.getConfig();
    }
}
//# sourceMappingURL=container.js.map