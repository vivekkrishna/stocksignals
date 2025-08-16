import { DataPoint } from '../interfaces/DataSource';
import { StreamEvent } from '../interfaces/StreamEvent';
import { ScenarioCacheConfig } from './ScenarioCache';
import { FastPathConfig, FastPathResult } from './FastPathSignalGenerator';
import { ComprehensiveAnalysisConfig, ComprehensiveAnalysisResult } from './ComprehensiveAnalysisEngine';
/**
 * Configuration for dual-path signal processor
 */
export interface DualPathConfig {
    /** Focus stocks configuration */
    focusStocks: string[];
    /** Fast path configuration */
    fastPath: FastPathConfig;
    /** Comprehensive path configuration */
    comprehensivePath: ComprehensiveAnalysisConfig;
    /** Scenario cache configuration */
    scenarioCache: ScenarioCacheConfig;
    /** Enable progressive enhancement (send fast signal first, then comprehensive) */
    enableProgressiveEnhancement: boolean;
    /** Maximum time to wait for related data points (ms) */
    relatedDataTimeout: number;
    /** Enable performance monitoring */
    enablePerformanceMonitoring: boolean;
}
/**
 * Result of dual-path processing
 */
export interface DualPathResult {
    /** Fast path result (always available) */
    fastPath: FastPathResult;
    /** Comprehensive path result (may be pending) */
    comprehensivePath: ComprehensiveAnalysisResult | undefined;
    /** Stream events generated during processing */
    streamEvents: StreamEvent[];
    /** Overall processing metrics */
    metrics: ProcessingMetrics;
    /** Whether comprehensive analysis is still running */
    comprehensiveAnalysisPending: boolean;
}
/**
 * Processing metrics
 */
export interface ProcessingMetrics {
    /** Total processing time for fast path */
    fastPathTime: number;
    /** Total processing time for comprehensive path (if completed) */
    comprehensivePathTime: number | undefined;
    /** Whether fast path met <1s target */
    fastPathTargetMet: boolean;
    /** Whether comprehensive path met <6s target */
    comprehensivePathTargetMet: boolean | undefined;
    /** Focus stock prioritization applied */
    focusStockPrioritization: boolean;
    /** Data points processed */
    dataPointsProcessed: number;
    /** Related data points found */
    relatedDataPointsFound: number;
}
/**
 * Event handlers for dual-path processing
 */
export interface DualPathEventHandlers {
    /** Called when fast path recommendation is ready */
    onFastPathComplete?: (result: FastPathResult, streamEvents: StreamEvent[]) => void;
    /** Called when comprehensive analysis is complete */
    onComprehensiveComplete?: (result: ComprehensiveAnalysisResult, streamEvents: StreamEvent[]) => void;
    /** Called when stream events are generated */
    onStreamEvent?: (event: StreamEvent) => void;
    /** Called when processing errors occur */
    onError?: (error: Error, context: string) => void;
}
/**
 * Dual-path signal processor that orchestrates fast and comprehensive analysis
 * Implements the core dual-path architecture for <1s fast signals and <6s comprehensive analysis
 */
export declare class DualPathSignalProcessor {
    private scenarioCache;
    private fastPathGenerator;
    private comprehensiveEngine;
    private config;
    private eventHandlers;
    private pendingAnalysis;
    private relatedDataBuffer;
    private processingStats;
    constructor(config: DualPathConfig, eventHandlers?: DualPathEventHandlers);
    /**
     * Process data point through dual-path architecture
     */
    processDataPoint(dataPoint: DataPoint): Promise<DualPathResult>;
    /**
     * Start comprehensive analysis in background
     */
    private startComprehensiveAnalysis;
    /**
     * Collect related data points for comprehensive analysis
     */
    private collectRelatedDataPoints;
    /**
     * Add related data point to buffer
     */
    addRelatedDataPoint(dataPoint: DataPoint): void;
    /**
     * Create stream event
     */
    private createStreamEvent;
    /**
     * Emit stream event to handlers
     */
    private emitStreamEvent;
    /**
     * Update processing statistics
     */
    private updateProcessingStats;
    /**
     * Get processing statistics
     */
    getProcessingStats(): {
        overallStats: {
            averageFastPathTime: number;
            averageComprehensivePathTime: number;
            fastPathTargetMetRate: number;
            comprehensivePathTargetMetRate: number;
            totalProcessedDataPoints: number;
        };
        stockStats: Record<string, {
            averageFastPathTime: number;
            averageComprehensivePathTime: number;
            processedCount: number;
            focusStockPrioritization: boolean;
        }>;
        focusStockPerformance: {
            averageFastPathTime: number;
            averageComprehensivePathTime: number;
            performanceAdvantage: number;
        };
    };
    /**
     * Get scenario cache statistics
     */
    getScenarioCacheStats(): {
        totalScenarios: number;
        scenariosByStock: Record<string, number>;
        recentMatches: number;
        averageConfidence: number;
    };
    /**
     * Get fast path generator statistics
     */
    getFastPathStats(): {
        averageProcessingTime: number;
        maxProcessingTime: number;
        processingTimesByStock: Record<string, {
            avg: number;
            max: number;
            count: number;
        }>;
        focusStockPerformance: Record<string, number>;
    };
    /**
     * Get comprehensive engine statistics
     */
    getComprehensiveEngineStats(): Record<string, {
        avg: number;
        max: number;
        count: number;
    }>;
    /**
     * Check if performance targets are being met
     */
    isPerformanceTargetMet(): {
        fastPath: boolean;
        comprehensivePath: boolean;
        overall: boolean;
    };
    /**
     * Clear expired data and optimize performance
     */
    cleanup(): void;
}
//# sourceMappingURL=DualPathSignalProcessor.d.ts.map