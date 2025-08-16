"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const WebSocketGateway_1 = require("../WebSocketGateway");
const ws_1 = __importDefault(require("ws"));
// Test configuration
const TEST_CONFIG = {
    port: 8081, // Use different port for testing
    heartbeatInterval: 1000, // 1 second for faster testing
    connectionTimeout: 5000, // 5 seconds
    maxConnections: 10,
    enableCompression: false
};
// Helper function to create test recommendation
const createTestRecommendation = (symbol, recommendation = 'BUY', confidence = 0.85) => ({
    id: `test-${symbol}-${Date.now()}`,
    symbol,
    recommendation,
    confidence,
    reasoning: [
        {
            category: 'technical',
            description: 'Strong momentum indicators',
            weight: 0.6,
            supportingData: { rsi: 65, macd: 'bullish' }
        }
    ],
    timestamp: new Date(),
    expiresAt: new Date(Date.now() + 3600000), // 1 hour
    factors: {
        technical: {
            rsi: { value: 65, signal: 'neutral' },
            macd: { value: 0.5, signal: 0.3, histogram: 0.2, trend: 'bullish' },
            movingAverages: { sma20: 150, sma50: 145, position: 'above' },
            bollingerBands: { upper: 160, middle: 150, lower: 140, position: 'within_bands' }
        },
        sentiment: {
            overallSentiment: 0.7,
            newsSentiment: { score: 0.8, articleCount: 5, sources: ['Reuters', 'Bloomberg'] }
        },
        fundamental: {
            peRatio: { current: 25, sectorAverage: 22, comparison: 'overvalued' },
            earnings: { lastQuarter: { actual: 2.5, expected: 2.3, surprise: 0.2 }, growth: 0.15 },
            revenue: { current: 1000000000, growth: 0.12 }
        }
    }
});
describe('WebSocketGateway', () => {
    let gateway;
    beforeEach(() => {
        gateway = new WebSocketGateway_1.WebSocketGateway(TEST_CONFIG);
    });
    afterEach(async () => {
        if (gateway) {
            await gateway.stop();
        }
    });
    describe('Server Lifecycle', () => {
        it('should start and stop the server successfully', async () => {
            const startPromise = gateway.start();
            await expect(startPromise).resolves.toBeUndefined();
            const stopPromise = gateway.stop();
            await expect(stopPromise).resolves.toBeUndefined();
        });
        it('should emit server_started event when started', async () => {
            const startedPromise = new Promise((resolve) => {
                gateway.once('server_started', resolve);
            });
            await gateway.start();
            const startedEvent = await startedPromise;
            expect(startedEvent).toEqual({ port: TEST_CONFIG.port });
        });
        it('should emit server_stopped event when stopped', async () => {
            await gateway.start();
            const stoppedPromise = new Promise((resolve) => {
                gateway.once('server_stopped', resolve);
            });
            await gateway.stop();
            await stoppedPromise;
        });
        it('should throw error when starting already running server', async () => {
            await gateway.start();
            await expect(gateway.start()).rejects.toThrow('WebSocket gateway is already running');
        });
    });
    describe('Client Connections', () => {
        beforeEach(async () => {
            await gateway.start();
        });
        it('should accept client connections', async () => {
            const connectionPromise = new Promise((resolve) => {
                gateway.once('user_connected', resolve);
            });
            const client = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=test-user`);
            const connectionEvent = await connectionPromise;
            expect(connectionEvent).toMatchObject({
                userId: 'test-user',
                totalConnections: 1
            });
            // Wait for connection to be fully established before closing
            await new Promise(resolve => setTimeout(resolve, 50));
            client.close();
        });
        it('should handle multiple client connections', async () => {
            const connections = [];
            gateway.on('user_connected', (event) => {
                connections.push(event);
            });
            const client1 = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=user1`);
            // Wait for first connection to establish
            await new Promise(resolve => setTimeout(resolve, 50));
            const client2 = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=user2`);
            // Wait for second connection to establish
            await new Promise(resolve => setTimeout(resolve, 50));
            expect(connections).toHaveLength(2);
            // Check that both users are connected (order may vary)
            const userIds = connections.map(c => c.userId);
            expect(userIds).toContain('user1');
            expect(userIds).toContain('user2');
            client1.close();
            client2.close();
        });
        it('should reject connections when at capacity', async () => {
            const maxConnections = TEST_CONFIG.maxConnections;
            const clients = [];
            // Create max connections
            for (let i = 0; i < maxConnections; i++) {
                const client = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=user${i}`);
                clients.push(client);
            }
            // Wait for connections to establish
            await new Promise(resolve => setTimeout(resolve, 100));
            // Try to create one more connection (should be rejected)
            const rejectedClient = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=rejected`);
            const closePromise = new Promise((resolve) => {
                rejectedClient.on('close', (code) => {
                    resolve(code);
                });
            });
            const closeCode = await closePromise;
            expect(closeCode).toBe(1013); // Server at capacity
            // Clean up
            clients.forEach(client => client.close());
        });
        it('should handle client disconnections', async () => {
            const disconnectionPromise = new Promise((resolve) => {
                gateway.once('user_disconnected', resolve);
            });
            const client = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=test-user`);
            // Wait for connection
            await new Promise(resolve => setTimeout(resolve, 50));
            client.close();
            const disconnectionEvent = await disconnectionPromise;
            expect(disconnectionEvent).toMatchObject({
                userId: 'test-user',
                totalConnections: 0
            });
        });
    });
    describe('Message Handling', () => {
        let client;
        beforeEach(async () => {
            await gateway.start();
            client = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=test-user`);
            // Wait for connection
            await new Promise((resolve) => {
                client.on('open', resolve);
            });
        });
        afterEach(() => {
            if (client) {
                client.close();
            }
        });
        it('should handle subscription messages', async () => {
            const messagePromise = new Promise((resolve) => {
                client.on('message', (data) => {
                    const message = JSON.parse(data.toString());
                    if (message.type === 'subscription_update') {
                        resolve(message);
                    }
                });
            });
            client.send(JSON.stringify({
                type: 'subscribe',
                data: {
                    symbols: ['AAPL', 'GOOGL'],
                    confidenceThreshold: 0.8,
                    preferences: {
                        instantSignals: true,
                        comprehensiveAnalysis: true,
                        streamEvents: false
                    }
                }
            }));
            const response = await messagePromise;
            expect(response).toMatchObject({
                type: 'subscription_update',
                data: {
                    status: 'subscribed',
                    subscription: {
                        symbols: ['AAPL', 'GOOGL'],
                        confidenceThreshold: 0.8,
                        preferences: {
                            instantSignals: true,
                            comprehensiveAnalysis: true,
                            streamEvents: false
                        }
                    }
                }
            });
        });
        it('should handle unsubscription messages', async () => {
            // First subscribe
            client.send(JSON.stringify({
                type: 'subscribe',
                data: { symbols: ['AAPL', 'GOOGL', 'MSFT'] }
            }));
            // Wait for subscription confirmation
            await new Promise(resolve => setTimeout(resolve, 50));
            const messagePromise = new Promise((resolve) => {
                client.on('message', (data) => {
                    const message = JSON.parse(data.toString());
                    if (message.type === 'subscription_update' && message.data.status === 'unsubscribed') {
                        resolve(message);
                    }
                });
            });
            client.send(JSON.stringify({
                type: 'unsubscribe',
                data: { symbols: ['GOOGL'] }
            }));
            const response = await messagePromise;
            expect(response).toMatchObject({
                type: 'subscription_update',
                data: {
                    status: 'unsubscribed',
                    subscription: {
                        symbols: ['AAPL', 'MSFT'] // GOOGL should be removed
                    }
                }
            });
        });
        it('should handle heartbeat messages', async () => {
            const messagePromise = new Promise((resolve) => {
                client.on('message', (data) => {
                    const message = JSON.parse(data.toString());
                    if (message.type === 'heartbeat') {
                        resolve(message);
                    }
                });
            });
            client.send(JSON.stringify({ type: 'heartbeat' }));
            const response = await messagePromise;
            expect(response).toMatchObject({
                type: 'heartbeat',
                data: { status: 'alive' }
            });
        });
        it('should handle invalid messages gracefully', async () => {
            const messagePromise = new Promise((resolve) => {
                client.on('message', (data) => {
                    const message = JSON.parse(data.toString());
                    if (message.type === 'error') {
                        resolve(message);
                    }
                });
            });
            client.send('invalid json');
            const response = await messagePromise;
            expect(response).toMatchObject({
                type: 'error',
                data: { message: 'Invalid message format' }
            });
        });
    });
    describe('Signal Broadcasting', () => {
        let client;
        let receivedMessages = [];
        beforeEach(async () => {
            await gateway.start();
            client = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=test-user`);
            receivedMessages = [];
            // Wait for connection and setup message handler
            await new Promise((resolve) => {
                client.on('open', resolve);
            });
            client.on('message', (data) => {
                const message = JSON.parse(data.toString());
                receivedMessages.push(message);
            });
            // Subscribe to AAPL
            client.send(JSON.stringify({
                type: 'subscribe',
                data: {
                    symbols: ['AAPL'],
                    confidenceThreshold: 0.7,
                    preferences: {
                        instantSignals: true,
                        comprehensiveAnalysis: true,
                        streamEvents: false
                    }
                }
            }));
            // Wait for subscription confirmation
            await new Promise(resolve => setTimeout(resolve, 50));
            receivedMessages = []; // Clear subscription messages
        });
        afterEach(() => {
            if (client) {
                client.close();
            }
        });
        it('should broadcast instant signals to subscribed users', async () => {
            const recommendation = createTestRecommendation('AAPL', 'BUY', 0.85);
            gateway.broadcastInstantSignal('AAPL', recommendation, 1200, 'cache');
            // Wait for message
            await new Promise(resolve => setTimeout(resolve, 50));
            expect(receivedMessages).toHaveLength(1);
            expect(receivedMessages[0]).toMatchObject({
                type: 'instant_signal',
                data: {
                    symbol: 'AAPL',
                    recommendation: expect.objectContaining({
                        recommendation: 'BUY',
                        confidence: 0.85
                    }),
                    processingTimeMs: 1200,
                    source: 'cache'
                }
            });
        });
        it('should broadcast comprehensive analysis to subscribed users', async () => {
            const recommendation = createTestRecommendation('AAPL', 'BUY', 0.92);
            const previousRecommendation = createTestRecommendation('AAPL', 'BUY', 0.85);
            const analysisDetails = {
                processingTimeMs: 5800,
                dataSourcesUsed: ['Benzinga', 'Alpha Vantage'],
                confidenceImprovement: 0.07
            };
            gateway.broadcastComprehensiveAnalysis('AAPL', recommendation, previousRecommendation, analysisDetails);
            // Wait for message
            await new Promise(resolve => setTimeout(resolve, 50));
            expect(receivedMessages).toHaveLength(1);
            expect(receivedMessages[0]).toMatchObject({
                type: 'comprehensive_analysis',
                data: {
                    symbol: 'AAPL',
                    recommendation: expect.objectContaining({
                        recommendation: 'BUY',
                        confidence: 0.92
                    }),
                    previousRecommendation: expect.objectContaining({
                        confidence: 0.85
                    }),
                    analysisDetails
                }
            });
        });
        it('should filter signals based on confidence threshold', async () => {
            // Set high confidence threshold
            client.send(JSON.stringify({
                type: 'subscribe',
                data: {
                    symbols: ['AAPL'],
                    confidenceThreshold: 0.9 // High threshold
                }
            }));
            await new Promise(resolve => setTimeout(resolve, 50));
            receivedMessages = []; // Clear subscription messages
            // Send low confidence signal (should be filtered out)
            const lowConfidenceRecommendation = createTestRecommendation('AAPL', 'BUY', 0.75);
            gateway.broadcastInstantSignal('AAPL', lowConfidenceRecommendation, 1200);
            // Send high confidence signal (should be delivered)
            const highConfidenceRecommendation = createTestRecommendation('AAPL', 'BUY', 0.95);
            gateway.broadcastInstantSignal('AAPL', highConfidenceRecommendation, 1200);
            await new Promise(resolve => setTimeout(resolve, 50));
            // Should only receive the high confidence signal
            expect(receivedMessages).toHaveLength(1);
            expect(receivedMessages[0].data.recommendation.confidence).toBe(0.95);
        });
        it('should not send signals for unsubscribed symbols', async () => {
            // Broadcast signal for GOOGL (not subscribed)
            const recommendation = createTestRecommendation('GOOGL', 'SELL', 0.85);
            gateway.broadcastInstantSignal('GOOGL', recommendation, 1200);
            await new Promise(resolve => setTimeout(resolve, 50));
            // Should not receive any messages
            expect(receivedMessages).toHaveLength(0);
        });
    });
    describe('Connection Statistics', () => {
        beforeEach(async () => {
            await gateway.start();
        });
        it('should track connection statistics', async () => {
            const client1 = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=user1`);
            const client2 = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=user2`);
            // Wait for connections
            await new Promise(resolve => setTimeout(resolve, 100));
            // Subscribe clients to different symbols
            client1.send(JSON.stringify({
                type: 'subscribe',
                data: { symbols: ['AAPL', 'GOOGL'] }
            }));
            client2.send(JSON.stringify({
                type: 'subscribe',
                data: { symbols: ['AAPL', 'MSFT'] }
            }));
            await new Promise(resolve => setTimeout(resolve, 50));
            const stats = gateway.getConnectionStats();
            expect(stats.totalConnections).toBe(2);
            expect(stats.activeUsers).toBe(2);
            expect(stats.subscriptionsBySymbol).toEqual({
                'AAPL': 2,
                'GOOGL': 1,
                'MSFT': 1
            });
            client1.close();
            client2.close();
        });
    });
    describe('Heartbeat and Connection Management', () => {
        beforeEach(async () => {
            await gateway.start();
        });
        it('should handle heartbeat monitoring', async () => {
            const client = new ws_1.default(`ws://localhost:${TEST_CONFIG.port}?userId=test-user`);
            await new Promise((resolve) => {
                client.on('open', resolve);
            });
            // Setup ping/pong handling
            client.on('ping', () => {
                client.pong();
            });
            // Wait for heartbeat cycle
            await new Promise(resolve => setTimeout(resolve, TEST_CONFIG.heartbeatInterval + 100));
            // Connection should still be alive
            expect(client.readyState).toBe(ws_1.default.OPEN);
            client.close();
        });
    });
});
//# sourceMappingURL=WebSocketGateway.test.js.map