"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpcomingEventsServiceFactory = void 0;
const inversify_1 = require("inversify");
const MockUpcomingEventsService_1 = require("../services/events/MockUpcomingEventsService");
const BenzingaUpcomingEventsService_1 = require("../services/events/BenzingaUpcomingEventsService");
let UpcomingEventsServiceFactory = class UpcomingEventsServiceFactory {
    createUpcomingEventsService(config) {
        console.log(`🏭 Creating UpcomingEventsService with mode: ${config.mode}`);
        switch (config.mode) {
            case 'mock':
                return new MockUpcomingEventsService_1.MockUpcomingEventsService(config);
            case 'real':
                if (!config.apiKey) {
                    console.warn('⚠️ No API key provided for real mode, falling back to mock');
                    return new MockUpcomingEventsService_1.MockUpcomingEventsService({ ...config, mode: 'mock' });
                }
                return new BenzingaUpcomingEventsService_1.BenzingaUpcomingEventsService(config);
            default:
                console.warn(`⚠️ Unknown mode: ${config.mode}, falling back to mock`);
                return new MockUpcomingEventsService_1.MockUpcomingEventsService({ ...config, mode: 'mock' });
        }
    }
};
exports.UpcomingEventsServiceFactory = UpcomingEventsServiceFactory;
exports.UpcomingEventsServiceFactory = UpcomingEventsServiceFactory = __decorate([
    (0, inversify_1.injectable)()
], UpcomingEventsServiceFactory);
//# sourceMappingURL=UpcomingEventsServiceFactory.js.map