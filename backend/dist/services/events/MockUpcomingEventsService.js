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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockUpcomingEventsService = void 0;
const inversify_1 = require("inversify");
let MockUpcomingEventsService = class MockUpcomingEventsService {
    constructor(config) {
        this.connectionStatus = 'disconnected';
        this.mockEvents = new Map();
        this.config = config;
        this.initializeMockData();
    }
    async getUpcomingEvents(symbol) {
        this.connectionStatus = 'connected';
        return this.mockEvents.get(symbol.toUpperCase()) || [];
    }
    async getUpcomingEventsForSymbols(symbols) {
        this.connectionStatus = 'connected';
        const result = new Map();
        for (const symbol of symbols) {
            const events = this.mockEvents.get(symbol.toUpperCase()) || [];
            result.set(symbol.toUpperCase(), events);
        }
        return result;
    }
    async getUpcomingEventsInRange(startDate, endDate) {
        this.connectionStatus = 'connected';
        const allEvents = [];
        for (const events of this.mockEvents.values()) {
            for (const event of events) {
                const eventDate = new Date(event.date);
                if (eventDate >= startDate && eventDate <= endDate) {
                    allEvents.push(event);
                }
            }
        }
        // Sort by date
        return allEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    async getNextEvent(symbol) {
        this.connectionStatus = 'connected';
        const events = await this.getUpcomingEvents(symbol);
        const now = new Date();
        // Find the next event after now
        const futureEvents = events.filter(event => new Date(event.date) > now);
        if (futureEvents.length === 0) {
            return null;
        }
        // Return the earliest future event
        return futureEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
    }
    getConnectionStatus() {
        return this.connectionStatus;
    }
    initializeMockData() {
        const now = new Date();
        // AAPL Events
        this.mockEvents.set('AAPL', [
            {
                symbol: 'AAPL',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
                description: 'Q1 2025 Earnings Call',
                importance: 'HIGH',
                source: 'Apple Investor Relations',
                details: {
                    expectedEPS: 2.45,
                    previousEPS: 2.18,
                    consensusEstimate: 2.42,
                    timeOfDay: 'AFTER_MARKET',
                    webcastUrl: 'https://investor.apple.com/investor-relations/default.aspx'
                }
            },
            {
                symbol: 'AAPL',
                type: 'CONFERENCE',
                date: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks from now
                description: 'Apple Developer Conference 2025',
                importance: 'MEDIUM',
                source: 'Apple Events',
                details: {
                    timeOfDay: 'DURING_MARKET',
                    webcastUrl: 'https://developer.apple.com/wwdc25/'
                }
            }
        ]);
        // TSLA Events
        this.mockEvents.set('TSLA', [
            {
                symbol: 'TSLA',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days from now
                description: 'Q4 2024 Earnings Call',
                importance: 'HIGH',
                source: 'Tesla Investor Relations',
                details: {
                    expectedEPS: 0.85,
                    previousEPS: 0.71,
                    consensusEstimate: 0.82,
                    timeOfDay: 'AFTER_MARKET',
                    webcastUrl: 'https://ir.tesla.com/'
                }
            },
            {
                symbol: 'TSLA',
                type: 'GUIDANCE',
                date: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week from now
                description: '2025 Production Guidance Update',
                importance: 'HIGH',
                source: 'Tesla',
                details: {
                    timeOfDay: 'PRE_MARKET'
                }
            }
        ]);
        // NVDA Events
        this.mockEvents.set('NVDA', [
            {
                symbol: 'NVDA',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days from now
                description: 'Q4 2024 Earnings Call',
                importance: 'HIGH',
                source: 'NVIDIA Investor Relations',
                details: {
                    expectedEPS: 5.15,
                    previousEPS: 4.02,
                    consensusEstimate: 5.08,
                    timeOfDay: 'AFTER_MARKET',
                    webcastUrl: 'https://investor.nvidia.com/'
                }
            },
            {
                symbol: 'NVDA',
                type: 'CONFERENCE',
                date: new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString(), // 3 weeks from now
                description: 'GTC 2025 AI Conference',
                importance: 'HIGH',
                source: 'NVIDIA',
                details: {
                    timeOfDay: 'DURING_MARKET',
                    webcastUrl: 'https://www.nvidia.com/gtc/'
                }
            }
        ]);
        // MSFT Events
        this.mockEvents.set('MSFT', [
            {
                symbol: 'MSFT',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days from now
                description: 'Q2 2025 Earnings Call',
                importance: 'HIGH',
                source: 'Microsoft Investor Relations',
                details: {
                    expectedEPS: 3.12,
                    previousEPS: 2.99,
                    consensusEstimate: 3.08,
                    timeOfDay: 'AFTER_MARKET',
                    webcastUrl: 'https://www.microsoft.com/en-us/Investor/'
                }
            }
        ]);
        // GOOGL Events
        this.mockEvents.set('GOOGL', [
            {
                symbol: 'GOOGL',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000).toISOString(), // 12 days from now
                description: 'Q4 2024 Earnings Call',
                importance: 'HIGH',
                source: 'Alphabet Investor Relations',
                details: {
                    expectedEPS: 1.85,
                    previousEPS: 1.55,
                    consensusEstimate: 1.82,
                    timeOfDay: 'AFTER_MARKET',
                    webcastUrl: 'https://abc.xyz/investor/'
                }
            }
        ]);
        // BBAI Events (Biotech example)
        this.mockEvents.set('BBAI', [
            {
                symbol: 'BBAI',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days from now
                description: 'Q4 2024 Earnings Call',
                importance: 'HIGH',
                source: 'BigBear.ai',
                details: {
                    expectedEPS: -0.15,
                    previousEPS: -0.22,
                    consensusEstimate: -0.18,
                    timeOfDay: 'AFTER_MARKET'
                }
            },
            {
                symbol: 'BBAI',
                type: 'FDA_APPROVAL',
                date: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 1 month from now
                description: 'AI Platform FDA Review Decision',
                importance: 'HIGH',
                source: 'FDA',
                details: {
                    timeOfDay: 'PRE_MARKET'
                }
            }
        ]);
        // UNH Events
        this.mockEvents.set('UNH', [
            {
                symbol: 'UNH',
                type: 'EARNINGS',
                date: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000).toISOString(), // 6 days from now
                description: 'Q4 2024 Earnings Call',
                importance: 'HIGH',
                source: 'UnitedHealth Group',
                details: {
                    expectedEPS: 6.85,
                    previousEPS: 6.56,
                    consensusEstimate: 6.78,
                    timeOfDay: 'PRE_MARKET',
                    webcastUrl: 'https://www.unitedhealthgroup.com/investors.html'
                }
            },
            {
                symbol: 'UNH',
                type: 'GUIDANCE',
                date: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks from now
                description: '2025 Financial Guidance Update',
                importance: 'MEDIUM',
                source: 'UnitedHealth Group',
                details: {
                    timeOfDay: 'PRE_MARKET'
                }
            }
        ]);
        console.log(`📅 MockUpcomingEventsService initialized with events for ${this.mockEvents.size} symbols`);
    }
};
exports.MockUpcomingEventsService = MockUpcomingEventsService;
exports.MockUpcomingEventsService = MockUpcomingEventsService = __decorate([
    (0, inversify_1.injectable)(),
    __metadata("design:paramtypes", [Object])
], MockUpcomingEventsService);
//# sourceMappingURL=MockUpcomingEventsService.js.map