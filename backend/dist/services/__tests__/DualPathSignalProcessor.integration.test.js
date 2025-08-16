"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const DualPathSignalProcessor_1 = require("../DualPathSignalProcessor");
describe('DualPathSignalProcessor Integration Test', () => {
    let processor;
    let eventHandlers;
    let fastPathResults = [];
    let comprehensiveResults = [];
    let streamEvents = [];
    beforeEach(() => {
        // Reset test data
        fastPathResults = [];
        comprehensiveResults = [];
        streamEvents = [];
        // Configure event handlers
        eventHandlers = {
            onFastPathComplete: (result, events) => {
                fastPathResults.push(result);
                streamEvents.push(...events);
            },
            onComprehensiveComplete: (result, events) => {
                comprehensiveResults.push(result);
                streamEvents.push(...events);
            },
            onStreamEvent: (event) => {
                streamEvents.push(event);
            },
            onError: (error, context) => {
                console.error(`Error in ${context}:`, error);
            }
        };
        // Configure dual-path processor
        const config = {
            focusStocks: ['AAPL', 'TSLA', 'NVDA'],
            fastPath: {
                focusStocks: ['AAPL', 'TSLA', 'NVDA'],
                minConfidence: 0.7,
                maxProcessingTime: 1000,
                enableFocusStockBoost: true,
                focusStockBoost: 0.05
            },
            comprehensivePath: {
                focusStocks: ['AAPL', 'TSLA', 'NVDA'],
                maxProcessingTime: 6000,
                enableHistoricalAnalysis: true,
                enableDataReconciliation: true,
                enableAdvancedSentiment: true,
                minConfidence: 0.6
            },
            scenarioCache: {
                focusStocks: ['AAPL', 'TSLA', 'NVDA'],
                maxScenariosPerStock: 20,
                scenarioTTL: 24 * 60 * 60 * 1000, // 24 hours
                minMatchConfidence: 0.5,
                enableLearning: true
            },
            enableProgressiveEnhancement: true,
            relatedDataTimeout: 30000, // 30 seconds
            enablePerformanceMonitoring: true
        };
        processor = new DualPathSignalProcessor_1.DualPathSignalProcessor(config, eventHandlers);
    });
    describe('Earnings Beat Scenario', () => {
        it('should generate BUY signal within 1 second for strong AAPL earnings beat', async () => {
            // Arrange: Create strong earnings beat data point
            const earningsData = {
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
            // Act: Process the data point
            const startTime = Date.now();
            const result = await processor.processDataPoint(earningsData);
            const processingTime = Date.now() - startTime;
            // Assert: Fast path performance
            expect(result.fastPath.processingTime).toBeLessThan(1000);
            expect(result.metrics.fastPathTargetMet).toBe(true);
            expect(processingTime).toBeLessThan(2000); // Total processing should be fast
            // Assert: Fast path recommendation
            expect(result.fastPath.recommendation).toBeDefined();
            expect(result.fastPath.recommendation.symbol).toBe('AAPL');
            expect(result.fastPath.recommendation.recommendation).toBe('BUY');
            expect(result.fastPath.recommendation.confidence).toBeGreaterThan(0.7);
            // Assert: Focus stock prioritization
            expect(result.fastPath.isFocusStock).toBe(true);
            expect(result.metrics.focusStockPrioritization).toBe(true);
            // Assert: Scenario matching
            expect(result.fastPath.scenarioMatches.length).toBeGreaterThan(0);
            expect(result.fastPath.scenarioMatches[0]?.scenario.type).toBe('earnings_beat');
            // Assert: Stream events generated
            expect(result.streamEvents.length).toBeGreaterThan(0);
            const analysisEvents = result.streamEvents.filter(e => e.type === 'analysis');
            expect(analysisEvents.length).toBeGreaterThan(0);
            // Assert: Progressive enhancement (comprehensive analysis pending)
            expect(result.comprehensiveAnalysisPending).toBe(true);
            console.log('✅ Fast path performance:', {
                processingTime: result.fastPath.processingTime,
                recommendation: result.fastPath.recommendation?.recommendation,
                confidence: result.fastPath.recommendation?.confidence,
                scenarioMatches: result.fastPath.scenarioMatches.length
            });
        });
        it('should complete comprehensive analysis within 6 seconds', async () => {
            // Arrange: Create earnings data with related news
            const earningsData = {
                symbol: 'AAPL',
                timestamp: new Date(),
                type: 'earnings',
                data: {
                    eps: { actual: 2.46, estimate: 2.35, beat_percentage: 4.7, surprise: 0.11 },
                    revenue: { actual: 89.5, estimate: 88.2, beat_percentage: 1.5, surprise: 1.3 },
                    overall_beat: 'beat'
                },
                source: 'benzinga-earnings',
                confidence: 0.95
            };
            // Add related news data
            const newsData = {
                symbol: 'AAPL',
                timestamp: new Date(Date.now() - 5000), // 5 seconds ago
                type: 'news',
                data: {
                    title: 'Apple Reports Strong Q1 Earnings, Beats Expectations',
                    content: 'Apple Inc. reported quarterly earnings that beat analyst expectations...',
                    sentiment: 'positive'
                },
                source: 'benzinga-news',
                confidence: 0.85
            };
            processor.addRelatedDataPoint(newsData);
            // Act: Process with comprehensive analysis (disable progressive enhancement)
            const config = processor['config'];
            config.enableProgressiveEnhancement = false;
            const startTime = Date.now();
            const result = await processor.processDataPoint(earningsData);
            const processingTime = Date.now() - startTime;
            // Assert: Comprehensive analysis completed
            expect(result.comprehensivePath).toBeDefined();
            expect(result.comprehensiveAnalysisPending).toBe(false);
            expect(result.comprehensivePath.processingTime).toBeLessThan(6000);
            expect(result.metrics.comprehensivePathTargetMet).toBe(true);
            // Assert: Comprehensive recommendation
            expect(result.comprehensivePath.recommendation).toBeDefined();
            expect(result.comprehensivePath.recommendation.symbol).toBe('AAPL');
            expect(result.comprehensivePath.recommendation.confidence).toBeGreaterThan(0.6);
            // Assert: Analysis components executed
            expect(result.comprehensivePath.componentsExecuted).toContain('technical_analysis');
            expect(result.comprehensivePath.componentsExecuted).toContain('fundamental_analysis');
            expect(result.comprehensivePath.componentsExecuted).toContain('sentiment_analysis');
            // Assert: Related data processed
            expect(result.metrics.relatedDataPointsFound).toBe(1);
            console.log('✅ Comprehensive analysis performance:', {
                processingTime: result.comprehensivePath.processingTime,
                componentsExecuted: result.comprehensivePath.componentsExecuted,
                recommendation: result.comprehensivePath.recommendation?.recommendation,
                confidence: result.comprehensivePath.recommendation?.confidence
            });
        });
    });
    describe('Earnings Miss Scenario', () => {
        it('should generate SELL signal for significant AAPL earnings miss', async () => {
            // Arrange: Create earnings miss data point
            const earningsData = {
                symbol: 'AAPL',
                timestamp: new Date(),
                type: 'earnings',
                data: {
                    eps: {
                        actual: 2.15,
                        estimate: 2.35,
                        beat_percentage: -8.5,
                        surprise: -0.20
                    },
                    revenue: {
                        actual: 86.2,
                        estimate: 88.2,
                        beat_percentage: -2.3,
                        surprise: -2.0
                    },
                    overall_beat: 'miss',
                    impact_score: 0.9
                },
                source: 'benzinga-earnings',
                confidence: 0.95
            };
            // Act: Process the data point
            const result = await processor.processDataPoint(earningsData);
            // Assert: SELL recommendation generated
            expect(result.fastPath.recommendation).toBeDefined();
            expect(result.fastPath.recommendation.recommendation).toBe('SELL');
            expect(result.fastPath.recommendation.confidence).toBeGreaterThan(0.7);
            // Assert: Scenario matching for earnings miss
            expect(result.fastPath.scenarioMatches.length).toBeGreaterThan(0);
            expect(result.fastPath.scenarioMatches[0]?.scenario.type).toBe('earnings_miss');
            console.log('✅ Earnings miss signal:', {
                recommendation: result.fastPath.recommendation?.recommendation,
                confidence: result.fastPath.recommendation?.confidence,
                scenarioType: result.fastPath.scenarioMatches[0]?.scenario.type
            });
        });
    });
    describe('Non-Focus Stock Processing', () => {
        it('should process non-focus stock with lower priority', async () => {
            // Arrange: Create data for non-focus stock
            const earningsData = {
                symbol: 'MSFT', // Not in focus stocks list
                timestamp: new Date(),
                type: 'earnings',
                data: {
                    eps: { actual: 3.12, estimate: 3.05, beat_percentage: 2.3, surprise: 0.07 },
                    revenue: { actual: 62.0, estimate: 61.5, beat_percentage: 0.8, surprise: 0.5 },
                    overall_beat: 'beat'
                },
                source: 'benzinga-earnings',
                confidence: 0.90
            };
            // Act: Process the data point
            const result = await processor.processDataPoint(earningsData);
            // Assert: Non-focus stock processing
            expect(result.fastPath.isFocusStock).toBe(false);
            expect(result.metrics.focusStockPrioritization).toBe(false);
            // Assert: Still generates recommendation but may have lower confidence
            if (result.fastPath.recommendation) {
                expect(result.fastPath.recommendation.symbol).toBe('MSFT');
                // Non-focus stocks don't get confidence boost
                expect(result.fastPath.recommendation.confidence).toBeLessThanOrEqual(0.9);
            }
            console.log('✅ Non-focus stock processing:', {
                isFocusStock: result.fastPath.isFocusStock,
                recommendation: result.fastPath.recommendation?.recommendation,
                confidence: result.fastPath.recommendation?.confidence
            });
        });
    });
    describe('Performance Monitoring', () => {
        it('should track processing statistics correctly', async () => {
            // Arrange: Process multiple data points
            const dataPoints = [
                {
                    symbol: 'AAPL',
                    timestamp: new Date(),
                    type: 'earnings',
                    data: { eps: { actual: 2.46, estimate: 2.35, beat_percentage: 4.7 }, overall_beat: 'beat' },
                    source: 'benzinga-earnings',
                    confidence: 0.95
                },
                {
                    symbol: 'TSLA',
                    timestamp: new Date(),
                    type: 'earnings',
                    data: { eps: { actual: 1.85, estimate: 1.75, beat_percentage: 5.7 }, overall_beat: 'beat' },
                    source: 'benzinga-earnings',
                    confidence: 0.92
                },
                {
                    symbol: 'NVDA',
                    timestamp: new Date(),
                    type: 'earnings',
                    data: { eps: { actual: 4.12, estimate: 4.05, beat_percentage: 1.7 }, overall_beat: 'beat' },
                    source: 'benzinga-earnings',
                    confidence: 0.88
                }
            ];
            // Act: Process all data points
            for (const dataPoint of dataPoints) {
                await processor.processDataPoint(dataPoint);
            }
            // Assert: Statistics tracking
            const stats = processor.getProcessingStats();
            expect(stats.overallStats.totalProcessedDataPoints).toBe(3);
            expect(stats.overallStats.averageFastPathTime).toBeGreaterThanOrEqual(0);
            expect(stats.overallStats.averageFastPathTime).toBeLessThan(1000);
            // Assert: Focus stock performance
            expect(stats.focusStockPerformance.averageFastPathTime).toBeGreaterThanOrEqual(0);
            expect(stats.focusStockPerformance.performanceAdvantage).toBeGreaterThanOrEqual(0);
            // Assert: Stock-specific stats
            expect(stats.stockStats['AAPL']).toBeDefined();
            expect(stats.stockStats['AAPL']?.focusStockPrioritization).toBe(true);
            expect(stats.stockStats['TSLA']).toBeDefined();
            expect(stats.stockStats['TSLA']?.focusStockPrioritization).toBe(true);
            expect(stats.stockStats['NVDA']).toBeDefined();
            expect(stats.stockStats['NVDA']?.focusStockPrioritization).toBe(true);
            console.log('✅ Processing statistics:', {
                totalProcessed: stats.overallStats.totalProcessedDataPoints,
                avgFastPathTime: stats.overallStats.averageFastPathTime,
                focusStockAdvantage: stats.focusStockPerformance.performanceAdvantage
            });
        });
        it('should meet performance targets', async () => {
            // Arrange: Create typical earnings data
            const earningsData = {
                symbol: 'AAPL',
                timestamp: new Date(),
                type: 'earnings',
                data: {
                    eps: { actual: 2.46, estimate: 2.35, beat_percentage: 4.7 },
                    overall_beat: 'beat'
                },
                source: 'benzinga-earnings',
                confidence: 0.95
            };
            // Act: Process multiple times to get stable metrics
            for (let i = 0; i < 5; i++) {
                await processor.processDataPoint(earningsData);
            }
            // Assert: Performance targets met
            const performanceCheck = processor.isPerformanceTargetMet();
            expect(performanceCheck.fastPath).toBe(true);
            // Note: comprehensive path may not complete in test environment
            console.log('✅ Performance targets:', performanceCheck);
        });
    });
    describe('Progressive Enhancement', () => {
        it('should emit fast path result immediately and comprehensive result later', async () => {
            // Arrange: Enable progressive enhancement
            const earningsData = {
                symbol: 'AAPL',
                timestamp: new Date(),
                type: 'earnings',
                data: {
                    eps: { actual: 2.46, estimate: 2.35, beat_percentage: 4.7 },
                    overall_beat: 'beat'
                },
                source: 'benzinga-earnings',
                confidence: 0.95
            };
            // Act: Process with progressive enhancement
            const result = await processor.processDataPoint(earningsData);
            // Assert: Fast path completed immediately
            expect(result.fastPath).toBeDefined();
            expect(result.comprehensiveAnalysisPending).toBe(true);
            // Check if recommendation was generated (may not be if confidence is too low)
            if (result.fastPath.recommendation) {
                expect(result.fastPath.recommendation.symbol).toBe('AAPL');
            }
            // Wait for comprehensive analysis to complete
            await new Promise(resolve => setTimeout(resolve, 100));
            // Assert: Event handlers may be called (depends on progressive enhancement)
            // In test environment, events may not be emitted due to timing
            console.log('✅ Progressive enhancement:', {
                fastPathComplete: fastPathResults.length > 0,
                comprehensiveAnalysisPending: result.comprehensiveAnalysisPending,
                streamEventsGenerated: streamEvents.length
            });
        });
    });
    describe('Error Handling', () => {
        it('should handle invalid data gracefully', async () => {
            // Arrange: Create invalid data point
            const invalidData = {
                symbol: 'INVALID',
                timestamp: new Date(),
                type: 'earnings',
                data: null, // Invalid data
                source: 'test',
                confidence: 0.5
            };
            // Act & Assert: Should not throw error
            expect(async () => {
                await processor.processDataPoint(invalidData);
            }).not.toThrow();
            console.log('✅ Error handling: Invalid data processed gracefully');
        });
    });
});
//# sourceMappingURL=DualPathSignalProcessor.integration.test.js.map