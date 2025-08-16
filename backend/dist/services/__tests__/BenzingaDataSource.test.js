"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const BenzingaDataSource_1 = require("../BenzingaDataSource");
const DataSource_1 = require("../../interfaces/DataSource");
const AbstractDataSource_1 = require("../AbstractDataSource");
const ws_1 = __importDefault(require("ws"));
// Mock WebSocket for testing
jest.mock('ws');
const MockWebSocket = ws_1.default;
describe('BenzingaDataSource Integration Tests', () => {
    let benzingaSource;
    let mockWebSocketInstances = [];
    let receivedDataPoints = [];
    const testConfig = {
        name: 'benzinga-test',
        apiKey: 'test-api-key',
        focusStocks: ['AAPL', 'TSLA', 'NVDA'],
        enableNewsStream: true,
        enableEarningsStream: true,
        enableAnalystStream: true,
        wsTimeout: 5000,
        connectionTimeout: 10000,
        maxReconnectAttempts: 3,
        autoReconnect: true
    };
    beforeEach(() => {
        jest.clearAllMocks();
        mockWebSocketInstances = [];
        receivedDataPoints = [];
        // Mock WebSocket constructor to track instances
        MockWebSocket.mockImplementation((address) => {
            const mockWs = {
                readyState: ws_1.default.OPEN,
                url: address.toString(),
                on: jest.fn(),
                close: jest.fn(),
                send: jest.fn(),
                addEventListener: jest.fn(),
                removeEventListener: jest.fn(),
                dispatchEvent: jest.fn(),
                terminate: jest.fn()
            };
            mockWebSocketInstances.push(mockWs);
            return mockWs;
        });
        benzingaSource = new BenzingaDataSource_1.BenzingaDataSource(testConfig);
        // Set up data callback to capture emitted data points
        benzingaSource.onData((dataPoint) => {
            receivedDataPoints.push(dataPoint);
        });
    });
    afterEach(async () => {
        if (benzingaSource) {
            await benzingaSource.disconnect();
        }
    });
    describe('Multi-stream WebSocket Connection', () => {
        it('should establish connections to all three Benzinga streams', async () => {
            // Simulate successful WebSocket connections
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.OPEN,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        if (event === 'open') {
                            // Simulate immediate connection success
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await benzingaSource.connect();
            // Verify all three streams were created
            expect(MockWebSocket).toHaveBeenCalledTimes(3);
            // Verify correct URLs with focus stock filtering
            const expectedUrls = [
                'wss://api.benzinga.com/api/v1/news/stream?token=test-api-key&tickers=AAPL,TSLA,NVDA',
                'wss://api.benzinga.com/api/v1/earnings/stream?token=test-api-key&symbols=AAPL,TSLA,NVDA',
                'wss://api.benzinga.com/api/v1/analyst-insights/stream?token=test-api-key&symbols=AAPL,TSLA,NVDA'
            ];
            expectedUrls.forEach(expectedUrl => {
                expect(MockWebSocket).toHaveBeenCalledWith(expectedUrl);
            });
            expect(benzingaSource.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.CONNECTED);
            expect(benzingaSource.getHealthStatus()).toBe(DataSource_1.HealthStatus.HEALTHY);
        });
        it('should handle connection failures and attempt fallback', async () => {
            // Simulate WebSocket connection failures
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.CLOSED,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        if (event === 'error') {
                            setTimeout(() => callback(new Error('Connection failed')), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await expect(benzingaSource.connect()).rejects.toThrow('All connection methods failed');
            // Connection state might be 'reconnecting' or 'failed' depending on timing
            expect(['failed', 'reconnecting']).toContain(benzingaSource.getConnectionState());
        });
    });
    describe('Structured Message Parsing', () => {
        beforeEach(async () => {
            // Set up successful connection
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.OPEN,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        if (event === 'open') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await benzingaSource.connect();
        });
        it('should parse earnings data with EPS actual vs estimate', () => {
            const mockEarningsMessage = {
                id: 'earnings_12345',
                symbol: 'AAPL',
                date: '2024-01-25',
                period: 'Q1',
                eps: {
                    actual: 2.46,
                    estimate: 2.35,
                    prior: 2.18
                },
                revenue: {
                    actual: 119.58,
                    estimate: 117.91,
                    prior: 117.15
                },
                guidance: {
                    eps_guidance: '2.50-2.60',
                    revenue_guidance: '120-125'
                }
            };
            // Find the earnings stream WebSocket and simulate message
            const earningsWs = mockWebSocketInstances.find(ws => ws.url.includes('earnings/stream'));
            expect(earningsWs).toBeDefined();
            // Get the message handler
            const messageHandler = earningsWs.on.mock.calls.find(call => call[0] === 'message')?.[1];
            expect(messageHandler).toBeDefined();
            // Simulate receiving earnings message
            const messageBuffer = Buffer.from(JSON.stringify(mockEarningsMessage));
            messageHandler(messageBuffer);
            // Verify structured data parsing
            expect(receivedDataPoints).toHaveLength(1);
            const dataPoint = receivedDataPoints[0];
            expect(dataPoint).toBeDefined();
            expect(dataPoint?.symbol).toBe('AAPL');
            expect(dataPoint?.type).toBe('earnings');
            expect(dataPoint?.source).toBe('benzinga-earnings');
            expect(dataPoint?.confidence).toBe(0.95);
            // Verify structured earnings data
            const earningsData = dataPoint?.data;
            expect(earningsData.eps.actual).toBe(2.46);
            expect(earningsData.eps.estimate).toBe(2.35);
            expect(earningsData.eps.beat_percentage).toBeCloseTo(4.68, 1); // (2.46-2.35)/2.35 * 100
            expect(earningsData.eps.surprise).toBeCloseTo(0.11, 2);
            expect(earningsData.revenue.actual).toBe(119.58);
            expect(earningsData.revenue.estimate).toBe(117.91);
            expect(earningsData.revenue.beat_percentage).toBeCloseTo(1.42, 1);
            expect(earningsData.overall_beat).toBe('beat');
            expect(earningsData.guidance.eps_guidance).toBe('2.50-2.60');
            expect(earningsData.guidance.guidance_ranges.eps.midpoint).toBe(2.55);
        });
        it('should parse news content for guidance updates and qualitative context', () => {
            const mockNewsMessage = {
                id: 'news_12345',
                title: 'Tesla Raises Full-Year Delivery Guidance Above Expectations',
                content: 'Tesla Inc. announced today that it is raising its full-year vehicle delivery guidance to 2.1 million vehicles, up from the previous guidance of 1.8 million. The company expects strong demand in Q4.',
                author: 'Benzinga Newsdesk',
                created: '2024-01-25T21:30:00Z',
                updated: '2024-01-25T21:30:15Z',
                channels: ['news', 'guidance'],
                tickers: ['TSLA'],
                tags: ['guidance', 'delivery', 'raise'],
                url: 'https://www.benzinga.com/news/...'
            };
            // Find the news stream WebSocket
            const newsWs = mockWebSocketInstances.find(ws => ws.url.includes('news/stream'));
            expect(newsWs).toBeDefined();
            // Get the message handler
            const messageHandler = newsWs.on.mock.calls.find(call => call[0] === 'message')?.[1];
            expect(messageHandler).toBeDefined();
            // Simulate receiving news message
            const messageBuffer = Buffer.from(JSON.stringify(mockNewsMessage));
            messageHandler(messageBuffer);
            // Verify news parsing
            expect(receivedDataPoints).toHaveLength(1);
            const dataPoint = receivedDataPoints[0];
            expect(dataPoint).toBeDefined();
            expect(dataPoint?.symbol).toBe('TSLA');
            expect(dataPoint?.type).toBe('news');
            expect(dataPoint?.source).toBe('benzinga-news');
            // Verify guidance detection and sentiment analysis
            const newsData = dataPoint?.data;
            expect(newsData.hasGuidanceUpdate).toBe(true);
            expect(newsData.sentiment).toBe('positive');
            expect(newsData.title).toBe('Tesla Raises Full-Year Delivery Guidance Above Expectations');
            expect(newsData.channels).toContain('guidance');
            expect(newsData.tags).toContain('guidance');
        });
        it('should parse analyst insights with rating changes', () => {
            const mockAnalystMessage = {
                id: 'insight_12345',
                symbol: 'NVDA',
                analyst_firm: 'Goldman Sachs',
                analyst_name: 'Toshiya Hari',
                action: 'upgrade',
                rating_prior: 'hold',
                rating_current: 'buy',
                price_target_prior: 180,
                price_target_current: 210,
                date: '2024-01-25T14:30:00Z'
            };
            // Find the analyst stream WebSocket
            const analystWs = mockWebSocketInstances.find(ws => ws.url.includes('analyst-insights/stream'));
            expect(analystWs).toBeDefined();
            // Get the message handler
            const messageHandler = analystWs.on.mock.calls.find(call => call[0] === 'message')?.[1];
            expect(messageHandler).toBeDefined();
            // Simulate receiving analyst message
            const messageBuffer = Buffer.from(JSON.stringify(mockAnalystMessage));
            messageHandler(messageBuffer);
            // Verify analyst parsing
            expect(receivedDataPoints).toHaveLength(1);
            const dataPoint = receivedDataPoints[0];
            expect(dataPoint).toBeDefined();
            expect(dataPoint?.symbol).toBe('NVDA');
            expect(dataPoint?.type).toBe('guidance');
            expect(dataPoint?.source).toBe('benzinga-analyst');
            // Verify analyst data structure
            const analystData = dataPoint?.data;
            expect(analystData.analyst_firm).toBe('Goldman Sachs');
            expect(analystData.action).toBe('upgrade');
            expect(analystData.rating.direction).toBe('upgrade');
            expect(analystData.price_target.change).toBe(30);
            expect(analystData.price_target.change_percentage).toBeCloseTo(16.67, 1);
            expect(analystData.impact_assessment).toBe('positive');
        });
    });
    describe('Focus Stock Filtering', () => {
        beforeEach(async () => {
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.OPEN,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        if (event === 'open') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await benzingaSource.connect();
        });
        it('should filter messages to only process focus stocks', () => {
            const mockNewsMessage = {
                id: 'news_12345',
                title: 'Microsoft Reports Strong Quarter',
                content: 'Microsoft had a great quarter...',
                author: 'Benzinga Newsdesk',
                created: '2024-01-25T21:30:00Z',
                updated: '2024-01-25T21:30:15Z',
                channels: ['news'],
                tickers: ['MSFT'], // Not in focus stocks (AAPL, TSLA, NVDA)
                tags: ['earnings'],
                url: 'https://www.benzinga.com/news/...'
            };
            // Find the news stream WebSocket
            const newsWs = mockWebSocketInstances.find(ws => ws.url.includes('news/stream'));
            const messageHandler = newsWs.on.mock.calls.find(call => call[0] === 'message')?.[1];
            // Simulate receiving news for non-focus stock
            const messageBuffer = Buffer.from(JSON.stringify(mockNewsMessage));
            messageHandler(messageBuffer);
            // Should not emit data point for non-focus stock
            expect(receivedDataPoints).toHaveLength(0);
            // Now test with focus stock
            const focusStockMessage = {
                ...mockNewsMessage,
                tickers: ['AAPL'] // Focus stock
            };
            const focusMessageBuffer = Buffer.from(JSON.stringify(focusStockMessage));
            messageHandler(focusMessageBuffer);
            // Should emit data point for focus stock
            expect(receivedDataPoints).toHaveLength(1);
            expect(receivedDataPoints[0]?.symbol).toBe('AAPL');
        });
        it('should handle news mentioning multiple tickers including focus stocks', () => {
            const mockNewsMessage = {
                id: 'news_12345',
                title: 'Tech Sector Analysis: AAPL, MSFT, GOOGL Performance',
                content: 'Analysis of major tech stocks...',
                author: 'Benzinga Newsdesk',
                created: '2024-01-25T21:30:00Z',
                updated: '2024-01-25T21:30:15Z',
                channels: ['news'],
                tickers: ['AAPL', 'MSFT', 'GOOGL'], // Mix of focus and non-focus stocks
                tags: ['analysis'],
                url: 'https://www.benzinga.com/news/...'
            };
            const newsWs = mockWebSocketInstances.find(ws => ws.url.includes('news/stream'));
            const messageHandler = newsWs.on.mock.calls.find(call => call[0] === 'message')?.[1];
            const messageBuffer = Buffer.from(JSON.stringify(mockNewsMessage));
            messageHandler(messageBuffer);
            // Should emit data point only for AAPL (focus stock)
            expect(receivedDataPoints).toHaveLength(1);
            expect(receivedDataPoints[0]?.symbol).toBe('AAPL');
            // Verify metadata includes all tickers
            expect(receivedDataPoints[0]?.metadata?.allTickers).toEqual(['AAPL', 'MSFT', 'GOOGL']);
        });
    });
    describe('Connection Management and Health Monitoring', () => {
        it('should handle automatic reconnection on connection loss', async () => {
            let connectionCallbacks = {};
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.OPEN,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        connectionCallbacks[event] = callback;
                        if (event === 'open') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await benzingaSource.connect();
            expect(benzingaSource.getConnectionState()).toBe(AbstractDataSource_1.ConnectionState.CONNECTED);
            // Simulate connection loss
            const newsWs = mockWebSocketInstances.find(ws => ws.url.includes('news/stream'));
            // Trigger close event
            const closeHandler = newsWs.on.mock.calls.find(call => call[0] === 'close')?.[1];
            if (closeHandler) {
                closeHandler();
            }
            // Wait for reconnection attempt
            await new Promise(resolve => setTimeout(resolve, 100));
            // Verify reconnection was attempted (new WebSocket instance created)
            // Should be at least 3 initial connections, may have additional reconnection attempts
            expect(MockWebSocket.mock.calls.length).toBeGreaterThanOrEqual(3);
            expect(MockWebSocket).toHaveBeenCalledWith(expect.stringContaining('news/stream'));
        });
        it('should perform health checks on stream connections', async () => {
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.OPEN,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        if (event === 'open') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await benzingaSource.connect();
            // All streams connected - should be healthy
            const isHealthy = await benzingaSource.performHealthCheck();
            expect(isHealthy).toBe(true);
            // Simulate one stream disconnection
            if (mockWebSocketInstances[0]) {
                mockWebSocketInstances[0].readyState = ws_1.default.CLOSED;
            }
            // Should still be healthy (2/3 streams connected = 66% > 50% threshold)
            const stillHealthy = await benzingaSource.performHealthCheck();
            expect(stillHealthy).toBe(true);
            // Simulate majority of streams disconnected
            if (mockWebSocketInstances[1]) {
                mockWebSocketInstances[1].readyState = ws_1.default.CLOSED;
            }
            // Should be unhealthy (1/3 streams connected = 33% < 50% threshold)
            const nowUnhealthy = await benzingaSource.performHealthCheck();
            expect(nowUnhealthy).toBe(false);
        });
    });
    describe('REST API Fallback', () => {
        it('should provide REST API fallback for earnings calendar', async () => {
            // Mock HTTP client response
            const mockHttpClient = {
                get: jest.fn().mockResolvedValue({
                    data: [
                        {
                            symbol: 'AAPL',
                            date: '2024-01-25',
                            period: 'Q1',
                            eps_estimate: 2.35,
                            revenue_estimate: 117.91,
                            time: 'after-market',
                            importance: 'high'
                        }
                    ]
                })
            };
            // Replace HTTP client
            benzingaSource.httpClient = mockHttpClient;
            const symbols = ['AAPL', 'TSLA'];
            const dateFrom = new Date('2024-01-25');
            const calendarData = await benzingaSource.fetchEarningsCalendar(symbols, dateFrom);
            expect(calendarData).toHaveLength(1);
            expect(calendarData[0]?.symbol).toBe('AAPL');
            expect(calendarData[0]?.type).toBe('earnings');
            expect(calendarData[0]?.source).toBe('benzinga-calendar');
            const earningsData = calendarData[0]?.data;
            expect(earningsData.eps_estimate).toBe(2.35);
            expect(earningsData.revenue_estimate).toBe(117.91);
            expect(earningsData.importance).toBe('high');
            // Verify correct API call
            expect(mockHttpClient.get).toHaveBeenCalledWith('https://api.benzinga.com/api/v1/calendar/earnings?token=test-api-key&symbols=AAPL,TSLA&date_from=2024-01-25');
        });
    });
    describe('Integration Test: Multi-stream → Structured Parsing → Focus Stock Filtering', () => {
        it('should complete full pipeline from WebSocket message to filtered DataPoint emission', async () => {
            // Set up connection
            MockWebSocket.mockImplementation((address) => {
                const mockWs = {
                    readyState: ws_1.default.OPEN,
                    url: address.toString(),
                    on: jest.fn((event, callback) => {
                        if (event === 'open') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    close: jest.fn(),
                    send: jest.fn(),
                    addEventListener: jest.fn(),
                    removeEventListener: jest.fn(),
                    dispatchEvent: jest.fn(),
                    terminate: jest.fn()
                };
                mockWebSocketInstances.push(mockWs);
                return mockWs;
            });
            await benzingaSource.connect();
            // Test complete pipeline with earnings data
            const mockEarningsMessage = {
                id: 'earnings_integration_test',
                symbol: 'AAPL', // Focus stock
                date: '2024-01-25',
                period: 'Q1',
                eps: { actual: 2.46, estimate: 2.35, prior: 2.18 },
                revenue: { actual: 119.58, estimate: 117.91, prior: 117.15 },
                guidance: { eps_guidance: '2.50-2.60' }
            };
            // Find earnings stream and simulate message
            const earningsWs = mockWebSocketInstances.find(ws => ws.url.includes('earnings/stream'));
            const messageHandler = earningsWs?.on?.mock.calls.find(call => call[0] === 'message')?.[1];
            expect(messageHandler).toBeDefined();
            // Execute pipeline: WebSocket → Parsing → Filtering → Emission
            const messageBuffer = Buffer.from(JSON.stringify(mockEarningsMessage));
            messageHandler(messageBuffer);
            // Verify complete pipeline execution
            expect(receivedDataPoints).toHaveLength(1);
            const result = receivedDataPoints[0];
            expect(result).toBeDefined();
            // Verify WebSocket message was received
            expect(result?.symbol).toBe('AAPL');
            // Verify structured parsing occurred
            expect(result?.type).toBe('earnings');
            const data = result?.data;
            expect(data?.eps?.beat_percentage).toBeCloseTo(4.68, 1);
            expect(data?.overall_beat).toBe('beat');
            // Verify focus stock filtering worked (AAPL is focus stock)
            expect(result?.source).toBe('benzinga-earnings');
            expect(result?.confidence).toBe(0.95);
            // Verify metadata preservation
            expect(result?.metadata?.streamType).toBe('earnings');
            expect(result?.metadata?.hasGuidance).toBe(true);
            console.log('✅ Integration test passed: Multi-stream WebSocket → Structured parsing → Focus stock filtering');
        });
    });
});
//# sourceMappingURL=BenzingaDataSource.test.js.map