"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FocusStockManager = void 0;
const inversify_1 = require("inversify");
const events_1 = require("events");
const stock_1 = require("../../../../shared/types/stock");
const types_1 = require("../../../di/types");
let FocusStockManager = class FocusStockManager extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.config = config;
        this.focusStocks = new Set();
        this.generalStocks = new Set();
        this.initializeFocusStocks();
    }
    addFocusStocks(symbols) {
        const previousSize = this.focusStocks.size;
        symbols.forEach(symbol => {
            this.focusStocks.add(symbol);
            this.generalStocks.delete(symbol);
        });
        if (this.focusStocks.size !== previousSize) {
            this.emit('focusStocksUpdated', { focusStocks: Array.from(this.focusStocks) });
        }
    }
    removeFocusStocks(symbols) {
        const previousSize = this.focusStocks.size;
        symbols.forEach(symbol => {
            this.focusStocks.delete(symbol);
        });
        if (this.focusStocks.size !== previousSize) {
            this.emit('focusStocksUpdated', { focusStocks: Array.from(this.focusStocks) });
        }
    }
    getFocusStocks() {
        return Array.from(this.focusStocks);
    }
    getStockPriority(symbol) {
        return this.focusStocks.has(symbol) ? stock_1.StockPriority.FOCUS : stock_1.StockPriority.GENERAL;
    }
    categorizeStocks(symbols) {
        const categorized = new Map();
        categorized.set(stock_1.StockPriority.FOCUS, []);
        categorized.set(stock_1.StockPriority.GENERAL, []);
        symbols.forEach(symbol => {
            const priority = this.getStockPriority(symbol);
            categorized.get(priority)?.push(symbol);
            if (priority === stock_1.StockPriority.GENERAL) {
                this.generalStocks.add(symbol);
            }
        });
        return categorized;
    }
    initializeFocusStocks() {
        if (this.config.focusStockConfig.symbols.length > 0) {
            this.config.focusStockConfig.symbols.forEach(symbol => {
                this.focusStocks.add(symbol);
            });
        }
    }
};
exports.FocusStockManager = FocusStockManager;
exports.FocusStockManager = FocusStockManager = __decorate([
    (0, inversify_1.injectable)(),
    __param(0, (0, inversify_1.inject)(types_1.TYPES.DataSourceConfig)),
    __metadata("design:paramtypes", [Object])
], FocusStockManager);
//# sourceMappingURL=FocusStockManager.js.map