"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const WebSocketManager_1 = require("../WebSocketManager");
const WebSocketClient_1 = require("../WebSocketClient");
// Test configuration
const TEST_CONFIG = {
    gateway: {
        port: 8082, // Different port for manager tests
        heartbeatInterval: 1000,
        connectionTimeout: 5000,
        maxConnections: 10,
        enableCompression: false
    },
    enableMetrics: true,
    metricsInterval: 1000 // 1 second for faster testing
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
            earnings: { lastQuarter: { actual: 2.5, expected: 2.3, surprise: 0.2 }, growth: 0.15 },
            revenue: { current: 1000000000, growth: 0.12 }
        }
    }
});
describe('WebSocketManager', () => {
    let manager;
    beforeEach(() => {
        manager = new WebSocketManager_1.WebSocketManager(TEST_CONFIG);
    });
    afterEach(async () => {
        if (manager) {
            await manager.stop();
        }
    });
    describe('Manager Lifecycle', () => {
        it('should start and stop successfully', async () => {
            await expect(manager.start()).resolves.toBeUndefined();
            await expect(manager.stop()).resolves.toBeUndefined();
        });
        it('should emit manager events', async () => {
            const startedPromise = new Promise((resolve) => {
                manager.once('manager_started', resolve);
            });
            const stoppedPromise = new Promise((resolve) => {
                manager.once('manager_stopped', resolve);
            });
            await manager.start();
            await startedPromise;
            await manager.stop();
            await stoppedPromise;
        });
    });
    describe('Signal Broadcasting', () => {
        let client;
        beforeEach(async () => {
            await manager.start();
            client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'test-user',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            client.subscribe(['AAPL'], 0.7, {
                instantSignals: true,
                comprehensiveAnalysis: true,
                streamEvents: false
            });
            // Wait for subscription
            await new Promise(resolve => setTimeout(resolve, 100));
        });
        afterEach(() => {
            if (client) {
                client.disconnect();
            }
        });
        it('should broadcast instant signals', async () => {
            const signalPromise = new Promise((resolve) => {
                client.once('instant_signal', resolve);
            });
            const broadcastPromise = new Promise((resolve) => {
                manager.once('instant_signal_broadcast', resolve);
            });
            const recommendation = createTestRecommendation('AAPL', 'BUY', 0.85);
            manager.broadcastInstantSignal('AAPL', recommendation, 1200);
            const [signalData, broadcastEvent] = await Promise.all([signalPromise, broadcastPromise]);
            expect(signalData).toMatchObject({
                symbol: 'AAPL',
                recommendation: expect.objectContaining({
                    recommendation: 'BUY',
                    confidence: 0.85
                }),
                processingTimeMs: 1200,
                source: 'cache'
            });
            expect(broadcastEvent).toMatchObject({
                symbol: 'AAPL',
                recommendation: 'BUY',
                confidence: 0.85,
                processingTimeMs: 1200,
                recipientCount: 1
            });
        });
        it('should broadcast comprehensive analysis', async () => {
            const analysisPromise = new Promise((resolve) => {
                client.once('comprehensive_analysis', resolve);
            });
            const broadcastPromise = new Promise((resolve) => {
                manager.once('comprehensive_analysis_broadcast', resolve);
            });
            const recommendation = createTestRecommendation('AAPL', 'BUY', 0.92);
            const previousRecommendation = createTestRecommendation('AAPL', 'BUY', 0.85);
            const analysisDetails = {
                processingTimeMs: 5800,
                dataSourcesUsed: ['Benzinga', 'Alpha Vantage'],
                confidenceImprovement: 0.07
            };
            manager.broadcastComprehensiveAnalysis('AAPL', recommendation, previousRecommendation, analysisDetails);
            const [analysisData, broadcastEvent] = await Promise.all([analysisPromise, broadcastPromise]);
            expect(analysisData).toMatchObject({
                symbol: 'AAPL',
                recommendation: expect.objectContaining({
                    recommendation: 'BUY',
                    confidence: 0.92
                }),
                previousRecommendation: expect.objectContaining({
                    confidence: 0.85
                }),
                analysisDetails
            });
            expect(broadcastEvent).toMatchObject({
                symbol: 'AAPL',
                recommendation: 'BUY',
                confidence: 0.92,
                confidenceImprovement: 0.07,
                processingTimeMs: 5800,
                recipientCount: 1
            });
        });
    });
    describe('Metrics and Statistics', () => {
        beforeEach(async () => {
            await manager.start();
        });
        it('should track metrics', async () => {
            // Wait a small amount to ensure uptime > 0
            await new Promise(resolve => setTimeout(resolve, 10));
            const initialMetrics = manager.getMetrics();
            expect(initialMetrics).toMatchObject({
                totalConnections: 0,
                activeUsers: 0,
                messagesPerSecond: 0,
                signalsBroadcast: 0,
                analysisDelivered: 0,
                averageLatency: 0,
                errorRate: 0
            });
            expect(initialMetrics.uptime).toBeGreaterThanOrEqual(0);
        });
        it('should update metrics after broadcasting signals', async () => {
            // Connect a client
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'test-user',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            client.subscribe(['AAPL']);
            await new Promise(resolve => setTimeout(resolve, 100));
            // Broadcast some signals
            const recommendation = createTestRecommendation('AAPL');
            manager.broadcastInstantSignal('AAPL', recommendation, 1200);
            manager.broadcastComprehensiveAnalysis('AAPL', recommendation, undefined, {
                processingTimeMs: 5800,
                dataSourcesUsed: ['Benzinga'],
                confidenceImprovement: 0.05
            });
            // Wait for metrics update
            await new Promise(resolve => setTimeout(resolve, 100));
            const metrics = manager.getMetrics();
            expect(metrics.signalsBroadcast).toBe(1);
            expect(metrics.analysisDelivered).toBe(1);
            expect(metrics.totalConnections).toBe(1);
            expect(metrics.activeUsers).toBe(1);
            client.disconnect();
        });
        it('should provide connection statistics', async () => {
            const initialStats = manager.getConnectionStats();
            expect(initialStats).toEqual({
                totalConnections: 0,
                activeUsers: 0,
                subscriptionsBySymbol: {}
            });
            // Connect clients
            const client1 = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'user1',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            const client2 = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'user2',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client1.connect();
            await client2.connect();
            client1.subscribe(['AAPL', 'GOOGL']);
            client2.subscribe(['AAPL', 'MSFT']);
            await new Promise(resolve => setTimeout(resolve, 100));
            const stats = manager.getConnectionStats();
            expect(stats.totalConnections).toBe(2);
            expect(stats.activeUsers).toBe(2);
            expect(stats.subscriptionsBySymbol).toEqual({
                'AAPL': 2,
                'GOOGL': 1,
                'MSFT': 1
            });
            client1.disconnect();
            client2.disconnect();
        });
        it('should check readiness status', async () => {
            expect(manager.isReady()).toBe(false);
            // Connect a client
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'test-user',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            await new Promise(resolve => setTimeout(resolve, 50));
            expect(manager.isReady()).toBe(true);
            client.disconnect();
        });
        it('should get subscriber count for symbols', async () => {
            expect(manager.getSubscriberCount('AAPL')).toBe(0);
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'test-user',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            client.subscribe(['AAPL', 'GOOGL']);
            await new Promise(resolve => setTimeout(resolve, 100));
            expect(manager.getSubscriberCount('AAPL')).toBe(1);
            expect(manager.getSubscriberCount('GOOGL')).toBe(1);
            expect(manager.getSubscriberCount('MSFT')).toBe(0);
            client.disconnect();
        });
    });
    describe('Subscription Management', () => {
        beforeEach(async () => {
            await manager.start();
        });
        it('should update user subscriptions', async () => {
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'test-user',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            await new Promise(resolve => setTimeout(resolve, 50));
            const updatePromise = new Promise((resolve) => {
                manager.once('subscription_updated', resolve);
            });
            manager.updateUserSubscription('test-user', {
                symbols: ['AAPL', 'GOOGL'],
                confidenceThreshold: 0.9
            });
            const updateEvent = await updatePromise;
            expect(updateEvent).toMatchObject({
                userId: 'test-user',
                subscription: {
                    symbols: ['AAPL', 'GOOGL'],
                    confidenceThreshold: 0.9
                }
            });
            client.disconnect();
        });
        it('should handle subscription errors for non-existent users', async () => {
            const errorPromise = new Promise((resolve) => {
                manager.once('subscription_error', resolve);
            });
            manager.updateUserSubscription('non-existent-user', {
                symbols: ['AAPL']
            });
            const errorEvent = await errorPromise;
            expect(errorEvent).toMatchObject({
                userId: 'non-existent-user',
                error: expect.any(Error)
            });
        });
    });
    describe('Event Forwarding', () => {
        beforeEach(async () => {
            await manager.start();
        });
        it('should forward gateway events', async () => {
            const events = [];
            manager.on('user_connected', () => events.push('user_connected'));
            manager.on('user_disconnected', () => events.push('user_disconnected'));
            manager.on('gateway_started', () => events.push('gateway_started'));
            const client = new WebSocketClient_1.WebSocketClient({
                url: `ws://localhost:${TEST_CONFIG.gateway.port}`,
                userId: 'test-user',
                reconnectInterval: 1000,
                maxReconnectAttempts: 3,
                heartbeatInterval: 5000
            });
            await client.connect();
            await new Promise(resolve => setTimeout(resolve, 50));
            client.disconnect();
            await new Promise(resolve => setTimeout(resolve, 50));
            expect(events).toContain('user_connected');
            expect(events).toContain('user_disconnected');
        });
    });
});
//# sourceMappingURL=WebSocketManager.test.js.map