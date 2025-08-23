"use strict";
/**
 * Legacy configuration utilities - DEPRECATED
 * Use the DI system from '../di' instead
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMultiSourceConfig = exports.getStockInfo = exports.getConfiguredStocks = void 0;
// Re-export DI functions for backward compatibility
var container_1 = require("../di/container");
Object.defineProperty(exports, "getConfiguredStocks", { enumerable: true, get: function () { return container_1.getConfiguredStocks; } });
Object.defineProperty(exports, "getStockInfo", { enumerable: true, get: function () { return container_1.getStockInfo; } });
Object.defineProperty(exports, "getMultiSourceConfig", { enumerable: true, get: function () { return container_1.getMultiSourceConfig; } });
//# sourceMappingURL=index.js.map