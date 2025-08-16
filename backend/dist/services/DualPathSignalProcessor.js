"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DualPathSignalProcessor = void 0;
const StreamEvent_1 = require("../interfaces/StreamEvent");
const ScenarioCache_1 = require("./ScenarioCache");
const FastPathSignalGenerator_1 = require("./FastPathSignalGenerator");
const ComprehensiveAnalysisEngine_1 = require("./ComprehensiveAnalysisEngine");
const uuid_1 = require("uuid");
/**
 * Dual-path signal processor that orchestrates fast and comprehensive analysis
 * Implements the core dual-path architecture for <1s fast signals and <6s comprehensive analysis
 */
class DualPathSignalProcessor {
    constructor(config, eventHandlers = {}) {
        // Processing state
        this.pendingAnalysis = new Map();
        this.relatedDataBuffer = new Map(); // symbol -> related data points
        this.processingStats = new Map(); // symbol -> metrics history
        this.config = config;
        this.eventHandlers = eventHandlers;
        // Initialize components
        this.scenarioCache = new ScenarioCache_1.ScenarioCache(config.scenarioCache);
        this.fastPathGenerator = new FastPathSignalGenerator_1.FastPathSignalGenerator(this.scenarioCache, config.fastPath);
        this.comprehensiveEngine = new ComprehensiveAnalysisEngine_1.ComprehensiveAnalysisEngine(config.comprehensivePath);
    }
    /**
     * Process data point through dual-path architecture
     */
    async processDataPoint(dataPoint) {
        const processingId = (0, uuid_1.v4)();
        const startTime = Date.now();
        const streamEvents = [];
        const isFocusStock = this.config.focusStocks.includes(dataPoint.symbol);
        // Create initial processing event
        const processingEvent = this.createStreamEvent('analysis', dataPoint.symbol, `Processing ${dataPoint.type} data for ${dataPoint.symbol}`, {
            analysisType: 'dual_path',
            inputDataPoints: 1,
            confidence: dataPoint.confidence,
            processingTimeMs: 0,
            keyFindings: [`${dataPoint.type} data from ${dataPoint.source}`]
        }, StreamEvent_1.EventPriority.HIGH, StreamEvent_1.EventStatus.PROCESSING);
        streamEvents.push(processingEvent);
        this.emitStreamEvent(processingEvent);
        try {
            // FAST PATH: Generate instant signal
            const fastPathStart = Date.now();
            const fastPathResult = await this.fastPathGenerator.generateSignal(dataPoint);
            const fastPathTime = Date.now() - fastPathStart;
            // Create fast path completion event
            const fastPathEvent = this.createStreamEvent('analysis', dataPoint.symbol, fastPathResult.recommendation
                ? `Fast signal: ${fastPathResult.recommendation.recommendation} (${(fastPathResult.recommendation.confidence * 100).toFixed(0)}% confidence)`
                : `Fast path: ${fastPathResult.skipReason}`, {
                analysisType: 'fast_path',
                inputDataPoints: 1,
                confidence: fastPathResult.recommendation?.confidence || 0,
                processingTimeMs: fastPathTime,
                keyFindings: fastPathResult.recommendation
                    ? [`${fastPathResult.recommendation.recommendation} recommendation generated`]
                    : [`No recommendation: ${fastPathResult.skipReason}`]
            }, fastPathResult.recommendation ? StreamEvent_1.EventPriority.HIGH : StreamEvent_1.EventPriority.MEDIUM, StreamEvent_1.EventStatus.COMPLETED);
            streamEvents.push(fastPathEvent);
            this.emitStreamEvent(fastPathEvent);
            // Emit fast path result immediately if progressive enhancement is enabled
            if (this.config.enableProgressiveEnhancement && fastPathResult.recommendation) {
                this.eventHandlers.onFastPathComplete?.(fastPathResult, [fastPathEvent]);
            }
            // COMPREHENSIVE PATH: Start background analysis
            let comprehensiveAnalysisPending = true;
            let comprehensiveResult;
            // Check if comprehensive analysis is already running for this symbol
            const existingAnalysis = this.pendingAnalysis.get(dataPoint.symbol);
            if (existingAnalysis) {
                // Wait for existing analysis or start new one
                try {
                    comprehensiveResult = await Promise.race([
                        existingAnalysis,
                        new Promise((_, reject) => setTimeout(() => reject(new Error('Existing analysis timeout')), 1000))
                    ]);
                    comprehensiveAnalysisPending = false;
                }
                catch {
                    // Start new analysis if existing one is taking too long
                }
            }
            if (!comprehensiveResult) {
                // Start comprehensive analysis
                const comprehensivePromise = this.startComprehensiveAnalysis(dataPoint, processingId, streamEvents);
                this.pendingAnalysis.set(dataPoint.symbol, comprehensivePromise);
                // If not using progressive enhancement, wait for comprehensive analysis
                if (!this.config.enableProgressiveEnhancement) {
                    try {
                        comprehensiveResult = await comprehensivePromise;
                        comprehensiveAnalysisPending = false;
                    }
                    catch (error) {
                        console.error('Comprehensive analysis failed:', error);
                        this.eventHandlers.onError?.(error, 'comprehensive_analysis');
                    }
                }
                else {
                    // Handle comprehensive analysis in background
                    comprehensivePromise
                        .then(result => {
                        this.pendingAnalysis.delete(dataPoint.symbol);
                        this.eventHandlers.onComprehensiveComplete?.(result, streamEvents);
                    })
                        .catch(error => {
                        this.pendingAnalysis.delete(dataPoint.symbol);
                        console.error('Background comprehensive analysis failed:', error);
                        this.eventHandlers.onError?.(error, 'background_comprehensive_analysis');
                    });
                }
            }
            // Calculate metrics
            const totalTime = Date.now() - startTime;
            const metrics = {
                fastPathTime,
                comprehensivePathTime: comprehensiveResult?.processingTime,
                fastPathTargetMet: fastPathTime < 1000,
                comprehensivePathTargetMet: comprehensiveResult ? comprehensiveResult.processingTime < 6000 : undefined,
                focusStockPrioritization: isFocusStock,
                dataPointsProcessed: 1,
                relatedDataPointsFound: this.relatedDataBuffer.get(dataPoint.symbol)?.length || 0
            };
            // Store processing stats
            this.updateProcessingStats(dataPoint.symbol, metrics);
            // Update processing event with completion
            processingEvent.status = StreamEvent_1.EventStatus.COMPLETED;
            processingEvent.durationMs = totalTime;
            this.emitStreamEvent(processingEvent);
            return {
                fastPath: fastPathResult,
                comprehensivePath: comprehensiveResult,
                streamEvents,
                metrics,
                comprehensiveAnalysisPending
            };
        }
        catch (error) {
            console.error('Dual-path processing error:', error);
            // Update processing event with failure
            processingEvent.status = StreamEvent_1.EventStatus.FAILED;
            processingEvent.durationMs = Date.now() - startTime;
            this.emitStreamEvent(processingEvent);
            this.eventHandlers.onError?.(error, 'dual_path_processing');
            throw error;
        }
    }
    /**
     * Start comprehensive analysis in background
     */
    async startComprehensiveAnalysis(dataPoint, processingId, streamEvents) {
        const comprehensiveStart = Date.now();
        // Create comprehensive analysis start event
        const comprehensiveStartEvent = this.createStreamEvent('analysis', dataPoint.symbol, `Starting comprehensive analysis for ${dataPoint.symbol}`, {
            analysisType: 'comprehensive',
            inputDataPoints: 1,
            confidence: 0,
            processingTimeMs: 0,
            keyFindings: ['Comprehensive analysis initiated']
        }, StreamEvent_1.EventPriority.MEDIUM, StreamEvent_1.EventStatus.PROCESSING);
        streamEvents.push(comprehensiveStartEvent);
        this.emitStreamEvent(comprehensiveStartEvent);
        // Collect related data points
        const relatedDataPoints = await this.collectRelatedDataPoints(dataPoint);
        // Perform comprehensive analysis
        const comprehensiveResult = await this.comprehensiveEngine.performAnalysis(dataPoint, relatedDataPoints);
        const comprehensiveTime = Date.now() - comprehensiveStart;
        // Create comprehensive analysis completion event
        const comprehensiveCompleteEvent = this.createStreamEvent('analysis', dataPoint.symbol, comprehensiveResult.recommendation
            ? `Comprehensive analysis: ${comprehensiveResult.recommendation.recommendation} (${(comprehensiveResult.recommendation.confidence * 100).toFixed(0)}% confidence)`
            : `Comprehensive analysis: ${comprehensiveResult.skipReason}`, {
            analysisType: 'comprehensive',
            inputDataPoints: 1 + relatedDataPoints.length,
            confidence: comprehensiveResult.recommendation?.confidence || 0,
            processingTimeMs: comprehensiveTime,
            keyFindings: comprehensiveResult.componentsExecuted
        }, comprehensiveResult.recommendation ? StreamEvent_1.EventPriority.HIGH : StreamEvent_1.EventPriority.MEDIUM, StreamEvent_1.EventStatus.COMPLETED);
        streamEvents.push(comprehensiveCompleteEvent);
        this.emitStreamEvent(comprehensiveCompleteEvent);
        return comprehensiveResult;
    }
    /**
     * Collect related data points for comprehensive analysis
     */
    async collectRelatedDataPoints(dataPoint) {
        const relatedData = this.relatedDataBuffer.get(dataPoint.symbol) || [];
        // Filter for recent and relevant data points
        const cutoffTime = new Date(Date.now() - this.config.relatedDataTimeout);
        const relevantData = relatedData.filter(dp => dp.timestamp > cutoffTime &&
            dp.source !== dataPoint.source // Avoid duplicate sources
        );
        return relevantData;
    }
    /**
     * Add related data point to buffer
     */
    addRelatedDataPoint(dataPoint) {
        const buffer = this.relatedDataBuffer.get(dataPoint.symbol) || [];
        buffer.push(dataPoint);
        // Keep only recent data points (last 10)
        if (buffer.length > 10) {
            buffer.shift();
        }
        this.relatedDataBuffer.set(dataPoint.symbol, buffer);
    }
    /**
     * Create stream event
     */
    createStreamEvent(type, symbol, description, details, priority, status) {
        const event = {
            id: (0, uuid_1.v4)(),
            timestamp: new Date(),
            type,
            description,
            details,
            priority,
            status,
            tags: symbol ? ['dual_path', symbol] : ['dual_path']
        };
        if (symbol) {
            event.symbol = symbol;
        }
        return event;
    }
    /**
     * Emit stream event to handlers
     */
    emitStreamEvent(event) {
        this.eventHandlers.onStreamEvent?.(event);
    }
    /**
     * Update processing statistics
     */
    updateProcessingStats(symbol, metrics) {
        const stats = this.processingStats.get(symbol) || [];
        stats.push(metrics);
        // Keep only last 100 measurements
        if (stats.length > 100) {
            stats.shift();
        }
        this.processingStats.set(symbol, stats);
    }
    /**
     * Get processing statistics
     */
    getProcessingStats() {
        let totalFastPathTime = 0;
        let totalComprehensivePathTime = 0;
        let totalFastPathCount = 0;
        let totalComprehensivePathCount = 0;
        let fastPathTargetMet = 0;
        let comprehensivePathTargetMet = 0;
        let totalDataPoints = 0;
        const stockStats = {};
        let focusStockFastPathTime = 0;
        let focusStockComprehensivePathTime = 0;
        let focusStockCount = 0;
        let nonFocusStockFastPathTime = 0;
        let nonFocusStockComprehensivePathTime = 0;
        let nonFocusStockCount = 0;
        for (const [symbol, metrics] of this.processingStats.entries()) {
            const isFocusStock = this.config.focusStocks.includes(symbol);
            let stockFastPathTime = 0;
            let stockComprehensivePathTime = 0;
            let stockComprehensiveCount = 0;
            for (const metric of metrics) {
                totalFastPathTime += metric.fastPathTime;
                totalFastPathCount++;
                stockFastPathTime += metric.fastPathTime;
                if (metric.comprehensivePathTime) {
                    totalComprehensivePathTime += metric.comprehensivePathTime;
                    totalComprehensivePathCount++;
                    stockComprehensivePathTime += metric.comprehensivePathTime;
                    stockComprehensiveCount++;
                }
                if (metric.fastPathTargetMet)
                    fastPathTargetMet++;
                if (metric.comprehensivePathTargetMet)
                    comprehensivePathTargetMet++;
                totalDataPoints += metric.dataPointsProcessed;
                // Focus stock performance tracking
                if (isFocusStock) {
                    focusStockFastPathTime += metric.fastPathTime;
                    if (metric.comprehensivePathTime) {
                        focusStockComprehensivePathTime += metric.comprehensivePathTime;
                    }
                    focusStockCount++;
                }
                else {
                    nonFocusStockFastPathTime += metric.fastPathTime;
                    if (metric.comprehensivePathTime) {
                        nonFocusStockComprehensivePathTime += metric.comprehensivePathTime;
                    }
                    nonFocusStockCount++;
                }
            }
            stockStats[symbol] = {
                averageFastPathTime: stockFastPathTime / metrics.length,
                averageComprehensivePathTime: stockComprehensiveCount > 0 ? stockComprehensivePathTime / stockComprehensiveCount : 0,
                processedCount: metrics.length,
                focusStockPrioritization: isFocusStock
            };
        }
        const avgFocusStockFastPath = focusStockCount > 0 ? focusStockFastPathTime / focusStockCount : 0;
        const avgNonFocusStockFastPath = nonFocusStockCount > 0 ? nonFocusStockFastPathTime / nonFocusStockCount : 0;
        const avgFocusStockComprehensive = focusStockCount > 0 ? focusStockComprehensivePathTime / focusStockCount : 0;
        return {
            overallStats: {
                averageFastPathTime: totalFastPathCount > 0 ? totalFastPathTime / totalFastPathCount : 0,
                averageComprehensivePathTime: totalComprehensivePathCount > 0 ? totalComprehensivePathTime / totalComprehensivePathCount : 0,
                fastPathTargetMetRate: totalFastPathCount > 0 ? fastPathTargetMet / totalFastPathCount : 0,
                comprehensivePathTargetMetRate: totalComprehensivePathCount > 0 ? comprehensivePathTargetMet / totalComprehensivePathCount : 0,
                totalProcessedDataPoints: totalDataPoints
            },
            stockStats,
            focusStockPerformance: {
                averageFastPathTime: avgFocusStockFastPath,
                averageComprehensivePathTime: avgFocusStockComprehensive,
                performanceAdvantage: avgNonFocusStockFastPath > 0 ? (avgNonFocusStockFastPath - avgFocusStockFastPath) / avgNonFocusStockFastPath : 0
            }
        };
    }
    /**
     * Get scenario cache statistics
     */
    getScenarioCacheStats() {
        return this.scenarioCache.getStats();
    }
    /**
     * Get fast path generator statistics
     */
    getFastPathStats() {
        return this.fastPathGenerator.getProcessingStats();
    }
    /**
     * Get comprehensive engine statistics
     */
    getComprehensiveEngineStats() {
        return this.comprehensiveEngine.getProcessingStats();
    }
    /**
     * Check if performance targets are being met
     */
    isPerformanceTargetMet() {
        const stats = this.getProcessingStats();
        const fastPathTarget = stats.overallStats.averageFastPathTime <= 1000;
        const comprehensivePathTarget = stats.overallStats.averageComprehensivePathTime <= 6000;
        return {
            fastPath: fastPathTarget,
            comprehensivePath: comprehensivePathTarget,
            overall: fastPathTarget && comprehensivePathTarget
        };
    }
    /**
     * Clear expired data and optimize performance
     */
    cleanup() {
        // Clear expired scenarios
        this.scenarioCache.clearExpiredScenarios();
        // Clear old related data
        const cutoffTime = new Date(Date.now() - this.config.relatedDataTimeout * 2);
        for (const [symbol, buffer] of this.relatedDataBuffer.entries()) {
            const validData = buffer.filter(dp => dp.timestamp > cutoffTime);
            if (validData.length !== buffer.length) {
                this.relatedDataBuffer.set(symbol, validData);
            }
        }
        // Clear old processing stats (keep last 1000 per symbol)
        for (const [symbol, stats] of this.processingStats.entries()) {
            if (stats.length > 1000) {
                stats.splice(0, stats.length - 1000);
            }
        }
    }
}
exports.DualPathSignalProcessor = DualPathSignalProcessor;
//# sourceMappingURL=DualPathSignalProcessor.js.map