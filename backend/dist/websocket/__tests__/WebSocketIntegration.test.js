"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const WebSocketManager_1 = require("../WebSocketManager");
const WebSocketClient_1 = require("../WebSocketClient");
// Test configuration
const TEST_CONFIG = {
    gateway: {
        port: 8083, // Different port for integration tests
        heartbeatInterval: 1000,
        connectionTimeout: 5000,
        maxConnections: 10,
        enableCompression: false
    },
    enableMetrics: true,
    metricsInterval: 1000
};
/**
 * Integration test demonstrating the complete flow:
 * Signal Generation → WebSocket Broadcast → User Receives Notification
 *
 * This test validates the requirement:
 * "Write integration test: Signal generation → WebSocket broadcast → user receives notification"
 */
describe('WebSocket Integration: Signal Generation to User Notification', () => {
    let manager;
    beforeEach(async () => {
        // Initialize WebSocket manager
        manager = new WebSocketManager_1.WebSocketManager(TEST_CONFIG);
        await manager.start();
    });
    afterEach(async () => {
        if (manager) {
            await manager.stop();
        }
    });
    describe('End-to-End Signal Flow', () => {
        it('should deliver instant signal from manager to user within 1.2 seconds', async () => {
            // Setup client
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'trader-1',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            // Subscribe to AAPL with confidence threshold
            client.subscribe(['AAPL'], 0.8, {
                instantSignals: true,
                comprehensiveAnalysis: true,
                streamEvents: false
            });
            // Wait for subscription
            await new Promise(resolve => setTimeout(resolve, 100));
            // Setup signal reception tracking
            const receivedSignals = [];
            const signalTimestamps = [];
            client.on('instant_signal', (data) => {
                receivedSignals.push({ type: 'instant', data });
                signalTimestamps.push(Date.now());
            });
            client.on('comprehensive_analysis', (data) => {
                receivedSignals.push({ type: 'comprehensive', data });
                signalTimestamps.push(Date.now());
            });
            // Create test recommendation
            const testRecommendation = {
                id: 'test-aapl-signal',
                symbol: 'AAPL',
                recommendation: 'BUY',
                confidence: 0.87,
                reasoning: [
                    {
                        category: 'earnings',
                        description: 'Strong earnings beat indicates positive momentum',
                        weight: 0.8,
                        supportingData: { earningsBeat: 0.047 }
                    }
                ],
                timestamp: new Date(),
                expiresAt: new Date(Date.now() + 3600000),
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
                        earnings: { lastQuarter: { actual: 2.46, expected: 2.35, surprise: 0.11 }, growth: 0.15 },
                        revenue: { current: 1000000000, growth: 0.12 }
                    }
                }
            };
            // Broadcast instant signal and measure timing
            const startTime = Date.now();
            manager.broadcastInstantSignal('AAPL', testRecommendation, 1200);
            // Wait for signal delivery
            await new Promise(resolve => setTimeout(resolve, 500));
            // Verify instant signal was received
            expect(receivedSignals.length).toBeGreaterThanOrEqual(1);
            const instantSignal = receivedSignals.find(s => s.type === 'instant');
            expect(instantSignal).toBeDefined();
            expect(instantSignal.data).toMatchObject({
                symbol: 'AAPL',
                recommendation: expect.objectContaining({
                    recommendation: 'BUY',
                    confidence: 0.87
                }),
                source: 'cache'
            });
            // Verify timing requirement: signal delivered quickly
            const instantSignalTime = signalTimestamps[0];
            if (instantSignalTime) {
                const instantLatency = instantSignalTime - startTime;
                expect(instantLatency).toBeLessThan(1200); // <1.2 seconds
            }
            client.disconnect();
        });
        it('should handle multiple concurrent users with different subscriptions', async () => {
            // Setup multiple clients with different preferences
            const clients = await Promise.all([
                createTestClient('trader-1', ['AAPL'], 0.8),
                createTestClient('trader-2', ['AAPL', 'GOOGL'], 0.9),
                createTestClient('trader-3', ['GOOGL'], 0.7)
            ]);
            // Track received signals per client
            const clientSignals = {
                'trader-1': [],
                'trader-2': [],
                'trader-3': []
            };
            clients.forEach((client, index) => {
                const userId = `trader-${index + 1}`;
                client.on('instant_signal', (data) => {
                    if (clientSignals[userId]) {
                        clientSignals[userId].push({ type: 'instant', data });
                    }
                });
            });
            // Wait for all subscriptions
            await new Promise(resolve => setTimeout(resolve, 200));
            // Create test recommendation for AAPL
            const aaplRecommendation = {
                id: 'test-aapl-multi',
                symbol: 'AAPL',
                recommendation: 'BUY',
                confidence: 0.85,
                reasoning: [{ category: 'test', description: 'test signal', weight: 1 }],
                timestamp: new Date(),
                expiresAt: new Date(Date.now() + 3600000),
                factors: {
                    technical: {
                        rsi: { value: 65, signal: 'neutral' },
                        macd: { value: 0.5, signal: 0.3, histogram: 0.2, trend: 'bullish' },
                        movingAverages: { sma20: 150, sma50: 145, position: 'above' },
                        bollingerBands: { upper: 160, middle: 150, lower: 140, position: 'within_bands' }
                    },
                    sentiment: {
                        overallSentiment: 0.7,
                        newsSentiment: { score: 0.8, articleCount: 5, sources: ['Reuters'] }
                    },
                    fundamental: {
                        peRatio: { current: 25, sectorAverage: 22, comparison: 'overvalued' },
                        earnings: { lastQuarter: { actual: 2.5, expected: 2.3, surprise: 0.2 }, growth: 0.15 },
                        revenue: { current: 1000000000, growth: 0.12 }
                    }
                }
            };
            // Broadcast AAPL signal (should reach trader-1 and trader-2)
            manager.broadcastInstantSignal('AAPL', aaplRecommendation, 1200);
            await new Promise(resolve => setTimeout(resolve, 500));
            // Verify signal distribution
            expect(clientSignals['trader-1']?.length || 0).toBeGreaterThan(0); // Subscribed to AAPL, threshold 0.8
            expect(clientSignals['trader-2']?.length || 0).toBe(0); // Subscribed to AAPL, but threshold 0.9 > 0.85 confidence
            expect(clientSignals['trader-3']?.length || 0).toBe(0); // Not subscribed to AAPL
            // Clean up
            clients.forEach(client => client.disconnect());
        });
        it('should respect confidence thresholds when broadcasting signals', async () => {
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'selective-trader',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            // Subscribe with high confidence threshold
            client.subscribe(['AAPL'], 0.95, {
                instantSignals: true,
                comprehensiveAnalysis: true,
                streamEvents: false
            });
            await new Promise(resolve => setTimeout(resolve, 100));
            const receivedSignals = [];
            client.on('instant_signal', (data) => {
                receivedSignals.push(data);
            });
            // Send low confidence signal (should be filtered out)
            const lowConfidenceRecommendation = {
                id: 'test-low-confidence',
                symbol: 'AAPL',
                recommendation: 'BUY',
                confidence: 0.85, // Below threshold of 0.95
                reasoning: [{ category: 'test', description: 'test', weight: 1 }],
                timestamp: new Date(),
                expiresAt: new Date(Date.now() + 3600000),
                factors: {
                    technical: {
                        rsi: { value: 65, signal: 'neutral' },
                        macd: { value: 0.5, signal: 0.3, histogram: 0.2, trend: 'bullish' },
                        movingAverages: { sma20: 150, sma50: 145, position: 'above' },
                        bollingerBands: { upper: 160, middle: 150, lower: 140, position: 'within_bands' }
                    },
                    sentiment: {
                        overallSentiment: 0.7,
                        newsSentiment: { score: 0.8, articleCount: 5, sources: ['Reuters'] }
                    },
                    fundamental: {
                        peRatio: { current: 25, sectorAverage: 22, comparison: 'overvalued' },
                        earnings: { lastQuarter: { actual: 2.5, expected: 2.3, surprise: 0.2 }, growth: 0.15 },
                        revenue: { current: 1000000000, growth: 0.12 }
                    }
                }
            };
            manager.broadcastInstantSignal('AAPL', lowConfidenceRecommendation, 1200);
            await new Promise(resolve => setTimeout(resolve, 100));
            // Should not receive the low confidence signal
            expect(receivedSignals).toHaveLength(0);
            // Send high confidence signal (should be received)
            const highConfidenceRecommendation = { ...lowConfidenceRecommendation, confidence: 0.97 };
            manager.broadcastInstantSignal('AAPL', highConfidenceRecommendation, 1200);
            await new Promise(resolve => setTimeout(resolve, 100));
            // Should receive the high confidence signal
            expect(receivedSignals).toHaveLength(1);
            expect(receivedSignals[0].recommendation.confidence).toBe(0.97);
            client.disconnect();
        });
        it('should maintain connection stability during high-frequency signal broadcasting', async () => {
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'high-frequency-trader',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            client.subscribe(['AAPL', 'GOOGL', 'MSFT'], 0.7);
            await new Promise(resolve => setTimeout(resolve, 100));
            const receivedSignals = [];
            let connectionErrors = 0;
            client.on('instant_signal', (data) => {
                receivedSignals.push(data);
            });
            client.on('error', () => {
                connectionErrors++;
            });
            // Broadcast multiple signals rapidly
            const symbols = ['AAPL', 'GOOGL', 'MSFT'];
            const signalCount = 20;
            for (let i = 0; i < signalCount; i++) {
                const symbol = symbols[i % symbols.length]; // Use non-null assertion since we know the array has elements
                const recommendation = {
                    id: `test-${symbol}-${i}`,
                    symbol: symbol,
                    recommendation: 'BUY',
                    confidence: 0.8 + (i % 20) / 100, // Varying confidence
                    reasoning: [{ category: 'test', description: `Signal ${i}`, weight: 1 }],
                    timestamp: new Date(),
                    expiresAt: new Date(Date.now() + 3600000),
                    factors: {
                        technical: {
                            rsi: { value: 65, signal: 'neutral' },
                            macd: { value: 0.5, signal: 0.3, histogram: 0.2, trend: 'bullish' },
                            movingAverages: { sma20: 150, sma50: 145, position: 'above' },
                            bollingerBands: { upper: 160, middle: 150, lower: 140, position: 'within_bands' }
                        },
                        sentiment: {
                            overallSentiment: 0.7,
                            newsSentiment: { score: 0.8, articleCount: 5, sources: ['Reuters'] }
                        },
                        fundamental: {
                            peRatio: { current: 25, sectorAverage: 22, comparison: 'overvalued' },
                            earnings: { lastQuarter: { actual: 2.5, expected: 2.3, surprise: 0.2 }, growth: 0.15 },
                            revenue: { current: 1000000000, growth: 0.12 }
                        }
                    }
                };
                manager.broadcastInstantSignal(symbol, recommendation, 1200);
                // Small delay to simulate realistic timing
                await new Promise(resolve => setTimeout(resolve, 10));
            }
            // Wait for all signals to be processed
            await new Promise(resolve => setTimeout(resolve, 1000));
            // Verify all signals were received without connection errors
            expect(receivedSignals.length).toBe(signalCount);
            expect(connectionErrors).toBe(0);
            // Verify connection is still alive
            expect(client.getConnectionStatus().isConnected).toBe(true);
            client.disconnect();
        });
    });
    describe('Performance and Reliability', () => {
        it('should track and report WebSocket metrics', async () => {
            const client = await createTestClient('metrics-trader', ['AAPL'], 0.8);
            // Generate some activity
            const recommendation = {
                id: 'metrics-test',
                symbol: 'AAPL',
                recommendation: 'BUY',
                confidence: 0.85,
                reasoning: [{ category: 'test', description: 'metrics test', weight: 1 }],
                timestamp: new Date(),
                expiresAt: new Date(Date.now() + 3600000),
                factors: {
                    technical: {
                        rsi: { value: 65, signal: 'neutral' },
                        macd: { value: 0.5, signal: 0.3, histogram: 0.2, trend: 'bullish' },
                        movingAverages: { sma20: 150, sma50: 145, position: 'above' },
                        bollingerBands: { upper: 160, middle: 150, lower: 140, position: 'within_bands' }
                    },
                    sentiment: {
                        overallSentiment: 0.7,
                        newsSentiment: { score: 0.8, articleCount: 5, sources: ['Reuters'] }
                    },
                    fundamental: {
                        peRatio: { current: 25, sectorAverage: 22, comparison: 'overvalued' },
                        earnings: { lastQuarter: { actual: 2.5, expected: 2.3, surprise: 0.2 }, growth: 0.15 },
                        revenue: { current: 1000000000, growth: 0.12 }
                    }
                }
            };
            manager.broadcastInstantSignal('AAPL', recommendation, 1200);
            await new Promise(resolve => setTimeout(resolve, 100));
            const metrics = manager.getMetrics();
            expect(metrics.totalConnections).toBe(1);
            expect(metrics.activeUsers).toBe(1);
            expect(metrics.signalsBroadcast).toBe(1);
            expect(metrics.uptime).toBeGreaterThan(0);
            client.disconnect();
        });
        it('should handle client disconnections gracefully', async () => {
            const client = await createTestClient('disconnect-test', ['AAPL'], 0.8);
            // Verify connection
            expect(manager.getConnectionStats().totalConnections).toBe(1);
            // Disconnect client
            client.disconnect();
            await new Promise(resolve => setTimeout(resolve, 100));
            // Verify cleanup
            expect(manager.getConnectionStats().totalConnections).toBe(0);
            expect(manager.getConnectionStats().activeUsers).toBe(0);
        });
    });
    // Helper function to create and connect a test client
    async function createTestClient(userId, symbols, confidenceThreshold) {
        const client = new WebSocketClient_1.WebSocketClient({
            url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
            userId,
            reconnectInterval: 1000,
            maxReconnectAttempts: 3,
            heartbeatInterval: 5000
        });
        await client.connect();
        client.subscribe(symbols, confidenceThreshold, {
            instantSignals: true,
            comprehensiveAnalysis: true,
            streamEvents: false
        });
        return client;
    }
});
//# sourceMappingURL=WebSocketIntegration.test.js.map