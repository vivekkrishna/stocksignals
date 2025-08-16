"use strict";
/**
 * Example usage of the Dual-Path Signal Processing System
 *
 * This example demonstrates how to:
 * 1. Set up the dual-path processor
 * 2. Process earnings data through both fast and comprehensive paths
 * 3. Handle progressive enhancement with event callbacks
 * 4. Monitor performance metrics
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupDualPathProcessor = setupDualPathProcessor;
exports.processAppleEarningsBeat = processAppleEarningsBeat;
exports.processTeslaEarningsMiss = processTeslaEarningsMiss;
exports.monitorPerformance = monitorPerformance;
exports.runExample = runExample;
const DualPathSignalProcessor_1 = require("../services/DualPathSignalProcessor");
// Example: Setting up the dual-path processor
async function setupDualPathProcessor() {
    console.log('🚀 Setting up Dual-Path Signal Processor...\n');
    // Configure the dual-path system
    const config = {
        focusStocks: ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL'],
        fastPath: {
            focusStocks: ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL'],
            minConfidence: 0.7,
            maxProcessingTime: 1000, // <1 second target
            enableFocusStockBoost: true,
            focusStockBoost: 0.05
        },
        comprehensivePath: {
            focusStocks: ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL'],
            maxProcessingTime: 6000, // <6 second target
            enableHistoricalAnalysis: true,
            enableDataReconciliation: true,
            enableAdvancedSentiment: true,
            minConfidence: 0.6
        },
        scenarioCache: {
            focusStocks: ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL'],
            maxScenariosPerStock: 20,
            scenarioTTL: 24 * 60 * 60 * 1000, // 24 hours
            minMatchConfidence: 0.5,
            enableLearning: true
        },
        enableProgressiveEnhancement: true,
        relatedDataTimeout: 30000, // 30 seconds
        enablePerformanceMonitoring: true
    };
    // Set up event handlers for progressive enhancement
    const eventHandlers = {
        onFastPathComplete: (result, streamEvents) => {
            console.log('⚡ FAST PATH COMPLETE (< 1 second):');
            if (result.recommendation) {
                console.log(`   📊 ${result.recommendation.symbol}: ${result.recommendation.recommendation}`);
                console.log(`   🎯 Confidence: ${(result.recommendation.confidence * 100).toFixed(1)}%`);
                console.log(`   ⏱️  Processing Time: ${result.processingTime}ms`);
                console.log(`   🔍 Scenario Matches: ${result.scenarioMatches.length}`);
            }
            else {
                console.log(`   ❌ No recommendation: ${result.skipReason}`);
            }
            console.log('');
        },
        onComprehensiveComplete: (result, streamEvents) => {
            console.log('🧠 COMPREHENSIVE ANALYSIS COMPLETE (< 6 seconds):');
            if (result.recommendation) {
                console.log(`   📊 ${result.recommendation.symbol}: ${result.recommendation.recommendation}`);
                console.log(`   🎯 Enhanced Confidence: ${(result.recommendation.confidence * 100).toFixed(1)}%`);
                console.log(`   ⏱️  Processing Time: ${result.processingTime}ms`);
                console.log(`   🔧 Components: ${result.componentsExecuted.join(', ')}`);
                console.log(`   📈 Historical Patterns: ${result.historicalPatterns.length}`);
            }
            else {
                console.log(`   ❌ No recommendation: ${result.skipReason}`);
            }
            console.log('');
        },
        onStreamEvent: (event) => {
            if (event.priority >= 3) { // Only log high priority events
                console.log(`📡 ${event.type}: ${event.description}`);
            }
        },
        onError: (error, context) => {
            console.error(`❌ Error in ${context}:`, error.message);
        }
    };
    return new DualPathSignalProcessor_1.DualPathSignalProcessor(config, eventHandlers);
}
// Example: Processing Apple earnings beat
async function processAppleEarningsBeat(processor) {
    console.log('📈 Processing Apple Earnings Beat...\n');
    const appleEarningsData = {
        symbol: 'AAPL',
        timestamp: new Date(),
        type: 'earnings',
        data: {
            id: 'aapl_q1_2025_earnings',
            period: 'Q1 2025',
            date: '2025-01-30',
            eps: {
                actual: 2.46,
                estimate: 2.35,
                prior: 2.18,
                beat_percentage: 4.7,
                surprise: 0.11
            },
            revenue: {
                actual: 89.5,
                estimate: 88.2,
                prior: 85.1,
                beat_percentage: 1.5,
                surprise: 1.3
            },
            guidance: {
                eps_guidance: '2.50-2.60',
                revenue_guidance: '92-95 billion'
            },
            overall_beat: 'beat',
            impact_score: 0.8
        },
        source: 'benzinga-earnings',
        confidence: 0.95,
        metadata: {
            streamType: 'earnings',
            period: 'Q1 2025',
            hasGuidance: true
        }
    };
    // Add some related news data for comprehensive analysis
    const relatedNews = {
        symbol: 'AAPL',
        timestamp: new Date(Date.now() - 10000), // 10 seconds ago
        type: 'news',
        data: {
            title: 'Apple Reports Strong Q1 Earnings, Beats Wall Street Expectations',
            content: 'Apple Inc. reported quarterly earnings that significantly beat analyst expectations, driven by strong iPhone sales and services revenue growth...',
            sentiment: 'positive',
            hasGuidanceUpdate: true
        },
        source: 'benzinga-news',
        confidence: 0.88
    };
    processor.addRelatedDataPoint(relatedNews);
    // Process the earnings data
    const startTime = Date.now();
    const result = await processor.processDataPoint(appleEarningsData);
    const totalTime = Date.now() - startTime;
    console.log('📊 PROCESSING SUMMARY:');
    console.log(`   ⏱️  Total Time: ${totalTime}ms`);
    console.log(`   🎯 Fast Path Target Met: ${result.metrics.fastPathTargetMet ? '✅' : '❌'}`);
    console.log(`   🧠 Comprehensive Target Met: ${result.metrics.comprehensivePathTargetMet ? '✅' : '❌'}`);
    console.log(`   🎯 Focus Stock: ${result.metrics.focusStockPrioritization ? '✅' : '❌'}`);
    console.log(`   📡 Stream Events: ${result.streamEvents.length}`);
    console.log('');
    return result;
}
// Example: Processing Tesla earnings miss
async function processTeslaEarningsMiss(processor) {
    console.log('📉 Processing Tesla Earnings Miss...\n');
    const teslaEarningsData = {
        symbol: 'TSLA',
        timestamp: new Date(),
        type: 'earnings',
        data: {
            eps: {
                actual: 1.65,
                estimate: 1.85,
                beat_percentage: -10.8,
                surprise: -0.20
            },
            revenue: {
                actual: 24.2,
                estimate: 25.1,
                beat_percentage: -3.6,
                surprise: -0.9
            },
            overall_beat: 'miss',
            impact_score: 0.9
        },
        source: 'benzinga-earnings',
        confidence: 0.93
    };
    const result = await processor.processDataPoint(teslaEarningsData);
    console.log('📊 TESLA PROCESSING RESULT:');
    if (result.fastPath.recommendation) {
        console.log(`   📊 Recommendation: ${result.fastPath.recommendation.recommendation}`);
        console.log(`   🎯 Confidence: ${(result.fastPath.recommendation.confidence * 100).toFixed(1)}%`);
    }
    console.log(`   ⏱️  Fast Path Time: ${result.fastPath.processingTime}ms`);
    console.log('');
    return result;
}
// Example: Monitoring performance metrics
async function monitorPerformance(processor) {
    console.log('📊 PERFORMANCE METRICS:\n');
    const stats = processor.getProcessingStats();
    console.log('🎯 Overall Performance:');
    console.log(`   Average Fast Path Time: ${stats.overallStats.averageFastPathTime.toFixed(1)}ms`);
    console.log(`   Average Comprehensive Time: ${stats.overallStats.averageComprehensivePathTime.toFixed(1)}ms`);
    console.log(`   Fast Path Target Met Rate: ${(stats.overallStats.fastPathTargetMetRate * 100).toFixed(1)}%`);
    console.log(`   Comprehensive Target Met Rate: ${(stats.overallStats.comprehensivePathTargetMetRate * 100).toFixed(1)}%`);
    console.log(`   Total Data Points Processed: ${stats.overallStats.totalProcessedDataPoints}`);
    console.log('');
    console.log('🎯 Focus Stock Performance:');
    console.log(`   Average Fast Path Time: ${stats.focusStockPerformance.averageFastPathTime.toFixed(1)}ms`);
    console.log(`   Average Comprehensive Time: ${stats.focusStockPerformance.averageComprehensivePathTime.toFixed(1)}ms`);
    console.log(`   Performance Advantage: ${(stats.focusStockPerformance.performanceAdvantage * 100).toFixed(1)}%`);
    console.log('');
    console.log('📈 Stock-Specific Stats:');
    Object.entries(stats.stockStats).forEach(([symbol, stockStat]) => {
        console.log(`   ${symbol}: ${stockStat.averageFastPathTime.toFixed(1)}ms avg (${stockStat.processedCount} processed)`);
    });
    console.log('');
    // Check if performance targets are being met
    const performanceCheck = processor.isPerformanceTargetMet();
    console.log('🎯 Performance Target Status:');
    console.log(`   Fast Path (<1s): ${performanceCheck.fastPath ? '✅' : '❌'}`);
    console.log(`   Comprehensive Path (<6s): ${performanceCheck.comprehensivePath ? '✅' : '❌'}`);
    console.log(`   Overall: ${performanceCheck.overall ? '✅' : '❌'}`);
    console.log('');
    // Scenario cache stats
    const cacheStats = processor.getScenarioCacheStats();
    console.log('🗄️  Scenario Cache Stats:');
    console.log(`   Total Scenarios: ${cacheStats.totalScenarios}`);
    console.log(`   Recent Matches: ${cacheStats.recentMatches}`);
    console.log(`   Average Confidence: ${(cacheStats.averageConfidence * 100).toFixed(1)}%`);
    console.log('');
}
// Main example execution
async function runExample() {
    try {
        console.log('🎯 DUAL-PATH SIGNAL PROCESSING EXAMPLE\n');
        console.log('This example demonstrates the dual-path architecture:');
        console.log('• Fast Path: <1 second instant signals using scenario cache');
        console.log('• Comprehensive Path: <6 second enhanced analysis with full context');
        console.log('• Progressive Enhancement: Fast signal first, then comprehensive update');
        console.log('• Focus Stock Prioritization: Enhanced performance for key stocks\n');
        // Setup the processor
        const processor = await setupDualPathProcessor();
        // Process different scenarios
        await processAppleEarningsBeat(processor);
        await processTeslaEarningsMiss(processor);
        // Wait a bit for comprehensive analysis to complete
        await new Promise(resolve => setTimeout(resolve, 100));
        // Monitor performance
        await monitorPerformance(processor);
        console.log('✅ Example completed successfully!');
        console.log('\nKey Takeaways:');
        console.log('• Fast path delivers instant signals within 1 second');
        console.log('• Comprehensive path provides enhanced analysis within 6 seconds');
        console.log('• Focus stocks get prioritized processing and confidence boosts');
        console.log('• Progressive enhancement allows immediate action with later refinement');
        console.log('• System tracks performance metrics to ensure targets are met');
    }
    catch (error) {
        console.error('❌ Example failed:', error);
    }
}
// Run the example if this file is executed directly
if (require.main === module) {
    runExample();
}
//# sourceMappingURL=dual-path-example.js.map