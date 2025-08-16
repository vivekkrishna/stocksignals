"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiRoutes = void 0;
const url_1 = require("url");
class ApiRoutes {
    async handleRequest(req, res) {
        // Enable CORS
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        if (req.method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
        }
        const parsedUrl = (0, url_1.parse)(req.url || '', true);
        const pathname = parsedUrl.pathname || '';
        try {
            // Route: GET /api/stocks/{symbol}/events
            const eventsMatch = pathname.match(/^\/api\/stocks\/([A-Z]+)\/events$/);
            if (eventsMatch && req.method === 'GET') {
                const symbol = eventsMatch[1];
                await this.handleGetUpcomingEvents(symbol, res);
                return;
            }
            // Route: GET /api/health
            if (pathname === '/api/health' && req.method === 'GET') {
                await this.handleHealthCheck(res);
                return;
            }
            // 404 Not Found
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Not Found' }));
        }
        catch (error) {
            console.error('API Error:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Internal Server Error' }));
        }
    }
    async handleGetUpcomingEvents(symbol, res) {
        const events = this.getMockUpcomingEvents(symbol);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            symbol,
            events,
            timestamp: new Date().toISOString()
        }));
    }
    async handleHealthCheck(res) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            service: 'stock-trading-assistant-api'
        }));
    }
    getMockUpcomingEvents(symbol) {
        const mockEvents = {
            'BBAI': [{
                    type: 'EARNINGS',
                    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
                    description: 'Q4 2024 Earnings Call',
                    importance: 'HIGH'
                }],
            'UNH': [{
                    type: 'GUIDANCE',
                    date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
                    description: '2025 Financial Guidance Update',
                    importance: 'MEDIUM'
                }],
            'AAPL': [
                {
                    type: 'CONFERENCE',
                    date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
                    description: 'Apple Developer Conference',
                    importance: 'LOW'
                },
                {
                    type: 'EARNINGS',
                    date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
                    description: 'Q1 2025 Earnings Call',
                    importance: 'HIGH'
                }
            ],
            'TSLA': [{
                    type: 'DIVIDEND',
                    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                    description: 'Ex-Dividend Date',
                    importance: 'MEDIUM'
                }],
            'NVDA': [{
                    type: 'SPLIT',
                    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
                    description: '4:1 Stock Split',
                    importance: 'HIGH'
                }],
            'MSFT': [{
                    type: 'EARNINGS',
                    date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
                    description: 'Q4 2024 Earnings Call',
                    importance: 'HIGH'
                }],
            'GOOGL': [{
                    type: 'CONFERENCE',
                    date: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
                    description: 'Google I/O Developer Conference',
                    importance: 'MEDIUM'
                }]
        };
        return mockEvents[symbol] || [{
                type: 'EARNINGS',
                date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
                description: 'Quarterly Earnings Call',
                importance: 'MEDIUM'
            }];
    }
}
exports.ApiRoutes = ApiRoutes;
//# sourceMappingURL=routes.js.map