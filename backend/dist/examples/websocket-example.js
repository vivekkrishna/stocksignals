"use strict";
/**
 * WebSocket Gateway Usage Example
 *
 * This example demonstrates how to use the WebSocket gateway for real-time
 * trading signal delivery. It shows the complete flow from signal generation
 * to user notification.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.runWebSocketExample = runWebSocketExample;
const websocket_1 = require("../websocket");
const WebSocketClient_1 = require("../websocket/WebSocketClient");
async function runWebSocketExample() {
    console.log('🚀 Starting WebSocket Gateway Example...\n');
    // 1. Initialize and start the WebSocket manager
    const manager = new websocket_1.WebSocketManager({
        ...websocket_1.DEFAULT_WEBSOCKET_CONFIG,
        gateway: {
            ...websocket_1.DEFAULT_WEBSOCKET_CONFIG.gateway,
            port: 8080 // Use standard port for example
        }
    });
    // Setup event listeners for monitoring
    manager.on('manager_started', () => {
        console.log('✅ WebSocket Manager started successfully');
    });
    manager.on('user_connected', (event) => {
        console.log(`👤 User connected: ${event.userId} (Total: ${event.totalConnections})`);
    });
    manager.on('instant_signal_broadcast', (event) => {
        console.log(`📡 Instant signal broadcast: ${event.symbol} ${event.recommendation} (${event.confidence * 100}% confidence) to ${event.recipientCount} users`);
    });
    manager.on('comprehensive_analysis_broadcast', (event) => {
        console.log(`📊 Comprehensive analysis broadcast: ${event.symbol} ${event.recommendation} (confidence improved by ${event.confidenceImprovement * 100}%) to ${event.recipientCount} users`);
    });
    await manager.start();
    console.log('🌐 WebSocket server listening on port 8080\n');
    // 2. Simulate multiple trading clients connecting
    const clients = await Promise.all([
        createTradingClient('trader-1', ['AAPL', 'GOOGL'], 0.8),
        createTradingClient('trader-2', ['AAPL', 'MSFT'], 0.9),
        createTradingClient('trader-3', ['TSLA', 'NVDA'], 0.7)
    ]);
    console.log('👥 All trading clients connected and subscribed\n');
    // 3. Simulate real-time trading signals
    console.log('📈 Simulating real-time trading signals...\n');
    // Instant signal for AAPL (should reach trader-1 and trader-2)
    const aaplRecommendation = {
        id: 'aapl-earnings-beat-2024',
        symbol: 'AAPL',
        recommendation: 'BUY',
        confidence: 0.87,
        reasoning: [
            {
                category: 'earnings',
                description: 'Q4 earnings beat expectations by 4.7%',
                weight: 0.6,
                supportingData: {
                    actualEPS: 2.46,
                    expectedEPS: 2.35,
                    surprise: 0.047
                }
            },
            {
                category: 'technical',
                description: 'Strong momentum with RSI at 65',
                weight: 0.4,
                supportingData: { rsi: 65, trend: 'bullish' }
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
                newsSentiment: {
                    score: 0.8,
                    articleCount: 12,
                    sources: ['Reuters', 'Bloomberg', 'CNBC']
                }
            },
            fundamental: {
                peRatio: { current: 25.4, sectorAverage: 22.1, comparison: 'overvalued' },
                earnings: {
                    lastQuarter: { actual: 2.46, expected: 2.35, surprise: 0.11 },
                    growth: 0.15
                },
                revenue: { current: 89500000000, growth: 0.12 }
            }
        },
        targetPrice: 195.50,
        timeHorizon: 'short'
    };
    // Broadcast instant signal (fast path - <1 second)
    manager.broadcastInstantSignal('AAPL', aaplRecommendation, 850);
    // Wait a moment, then broadcast comprehensive analysis
    await new Promise(resolve => setTimeout(resolve, 2000));
    // Enhanced recommendation with improved confidence
    const enhancedRecommendation = {
        ...aaplRecommendation,
        confidence: 0.92,
        reasoning: [
            ...aaplRecommendation.reasoning,
            {
                category: 'sentiment',
                description: 'Positive analyst sentiment with 3 upgrades',
                weight: 0.3,
                supportingData: { upgrades: 3, downgrades: 0 }
            }
        ]
    };
    manager.broadcastComprehensiveAnalysis('AAPL', enhancedRecommendation, aaplRecommendation, {
        processingTimeMs: 4200,
        dataSourcesUsed: ['Benzinga', 'Alpha Vantage', 'Financial Modeling Prep'],
        confidenceImprovement: 0.05
    });
    // 4. Simulate additional signals for other stocks
    await new Promise(resolve => setTimeout(resolve, 1000));
    const tslaRecommendation = {
        id: 'tsla-delivery-numbers-2024',
        symbol: 'TSLA',
        recommendation: 'HOLD',
        confidence: 0.75,
        reasoning: [
            {
                category: 'fundamental',
                description: 'Q4 delivery numbers met expectations',
                weight: 0.7,
                supportingData: { deliveries: 484507, expected: 485000 }
            }
        ],
        timestamp: new Date(),
        expiresAt: new Date(Date.now() + 3600000),
        factors: {
            technical: {
                rsi: { value: 45, signal: 'neutral' },
                macd: { value: -0.2, signal: -0.1, histogram: -0.1, trend: 'bearish' },
                movingAverages: { sma20: 245, sma50: 250, position: 'below' },
                bollingerBands: { upper: 260, middle: 245, lower: 230, position: 'within_bands' }
            },
            sentiment: {
                overallSentiment: 0.3,
                newsSentiment: { score: 0.4, articleCount: 8, sources: ['Reuters', 'Bloomberg'] }
            },
            fundamental: {
                peRatio: { current: 45.2, sectorAverage: 25.3, comparison: 'overvalued' },
                earnings: { lastQuarter: { actual: 0.85, expected: 0.82, surprise: 0.03 }, growth: 0.08 },
                revenue: { current: 25167000000, growth: 0.03 }
            }
        },
        timeHorizon: 'medium'
    };
    manager.broadcastInstantSignal('TSLA', tslaRecommendation, 920);
    // 5. Display connection statistics
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('\n📊 Connection Statistics:');
    const stats = manager.getConnectionStats();
    console.log(`   Total Connections: ${stats.totalConnections}`);
    console.log(`   Active Users: ${stats.activeUsers}`);
    console.log('   Subscriptions by Symbol:');
    Object.entries(stats.subscriptionsBySymbol).forEach(([symbol, count]) => {
        console.log(`     ${symbol}: ${count} subscribers`);
    });
    const metrics = manager.getMetrics();
    console.log('\n📈 Performance Metrics:');
    console.log(`   Signals Broadcast: ${metrics.signalsBroadcast}`);
    console.log(`   Analysis Delivered: ${metrics.analysisDelivered}`);
    console.log(`   Average Latency: ${metrics.averageLatency.toFixed(2)}ms`);
    console.log(`   Uptime: ${(metrics.uptime / 1000).toFixed(1)}s`);
    // 6. Cleanup
    console.log('\n🧹 Cleaning up...');
    clients.forEach(client => client.disconnect());
    await manager.stop();
    console.log('✅ WebSocket Gateway Example completed successfully!');
}
/**
 * Helper function to create and connect a trading client
 */
async function createTradingClient(userId, symbols, confidenceThreshold) {
    const client = new WebSocketClient_1.WebSocketClient({
        url: 'ws://localhost:8080',
        userId,
        reconnectInterval: 1000,
        maxReconnectAttempts: 3,
        heartbeatInterval: 30000
    });
    // Setup event listeners
    client.on('connected', () => {
        console.log(`🔗 ${userId} connected to WebSocket gateway`);
    });
    client.on('instant_signal', (data) => {
        console.log(`⚡ ${userId} received instant signal: ${data.symbol} ${data.recommendation.recommendation} (${(data.recommendation.confidence * 100).toFixed(1)}% confidence)`);
    });
    client.on('comprehensive_analysis', (data) => {
        console.log(`📋 ${userId} received comprehensive analysis: ${data.symbol} ${data.recommendation.recommendation} (${(data.recommendation.confidence * 100).toFixed(1)}% confidence, +${(data.analysisDetails.confidenceImprovement * 100).toFixed(1)}%)`);
    });
    client.on('subscription_update', (data) => {
        if (data.status === 'subscribed') {
            console.log(`📝 ${userId} subscribed to: ${data.subscription.symbols?.join(', ')} (threshold: ${(data.subscription.confidenceThreshold || 0) * 100}%)`);
        }
    });
    client.on('error', (error) => {
        console.error(`❌ ${userId} error:`, error.message);
    });
    // Connect and subscribe
    await client.connect();
    client.subscribe(symbols, confidenceThreshold, {
        instantSignals: true,
        comprehensiveAnalysis: true,
        streamEvents: false
    });
    return client;
}
// Run the example if this file is executed directly
if (require.main === module) {
    runWebSocketExample().catch(console.error);
}
//# sourceMappingURL=websocket-example.js.map