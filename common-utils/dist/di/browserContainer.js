"use strict";
/**
 * Browser-specific dependency injection container
 * Uses embedded configuration instead of YAML loading
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.browserContainer = void 0;
exports.createBrowserContainer = createBrowserContainer;
exports.getBrowserMultiSourceConfigService = getBrowserMultiSourceConfigService;
exports.getBrowserConfiguredStocks = getBrowserConfiguredStocks;
exports.getBrowserStockInfo = getBrowserStockInfo;
exports.getBrowserMultiSourceConfig = getBrowserMultiSourceConfig;
const inversify_1 = require("inversify");
require("reflect-metadata");
const types_1 = require("./types");
// Browser-specific service implementation
const BrowserConfigService_1 = require("../services/BrowserConfigService");
/**
 * Create and configure the browser-specific DI container
 */
function createBrowserContainer() {
    const container = new inversify_1.Container();
    // Configuration services - browser version
    container.bind(types_1.COMMON_TYPES.MultiSourceConfigService)
        .to(BrowserConfigService_1.BrowserConfigService)
        .inSingletonScope();
    return container;
}
/**
 * Browser container instance
 */
exports.browserContainer = createBrowserContainer();
/**
 * Convenience function to get the multi-source config service
 */
function getBrowserMultiSourceConfigService() {
    return exports.browserContainer.get(types_1.COMMON_TYPES.MultiSourceConfigService);
}
/**
 * Convenience function to get configured stocks (browser)
 */
async function getBrowserConfiguredStocks() {
    const configService = getBrowserMultiSourceConfigService();
    return await configService.getConfiguredStocks();
}
/**
 * Convenience function to get stock info (browser)
 */
async function getBrowserStockInfo() {
    const configService = getBrowserMultiSourceConfigService();
    return await configService.getStockInfo();
}
/**
 * Convenience function to get multi-source config (browser)
 */
async function getBrowserMultiSourceConfig() {
    const configService = getBrowserMultiSourceConfigService();
    return await configService.getConfig();
}
//# sourceMappingURL=browserContainer.js.map