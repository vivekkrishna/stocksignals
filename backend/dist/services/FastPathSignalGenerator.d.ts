import { DataPoint } from '../interfaces/DataSource';
import { Recommendation } from '../interfaces/Recommendation';
import { ScenarioCache, ScenarioMatch } from './ScenarioCache';
/**
 * Configuration for fast path signal generation
 */
export interface FastPathConfig {
    /** Focus stocks that get priority processing */
    focusStocks: string[];
    /** Minimum confidence threshold for generating signals */
    minConfidence: number;
    /** Maximum processing time in milliseconds (target <1000ms) */
    maxProcessingTime: number;
    /** Enable confidence boosting for focus stocks */
    enableFocusStockBoost: boolean;
    /** Confidence boost amount for focus stocks */
    focusStockBoost: number;
}
/**
 * Result of fast path signal generation
 */
export interface FastPathResult {
    /** Generated recommendation (if any) */
    recommendation?: Recommendation;
    /** Processing time in milliseconds */
    processingTime: number;
    /** Whether this was processed as a focus stock */
    isFocusStock: boolean;
    /** Scenario matches found */
    scenarioMatches: ScenarioMatch[];
    /** Reason if no recommendation was generated */
    skipReason?: string;
}
/**
 * Fast-path signal generator for instant recommendations (<1 second)
 * Uses pre-computed scenarios and pattern matching for rapid response
 */
export declare class FastPathSignalGenerator {
    private scenarioCache;
    private config;
    private processingStats;
    constructor(scenarioCache: ScenarioCache, config: FastPathConfig);
    /**
     * Generate instant signal from data point using scenario matching
     */
    generateSignal(dataPoint: DataPoint): Promise<FastPathResult>;
    /**
     * Create recommendation from scenario match
     */
    private createRecommendation;
    /**
     * Generate reasoning details from scenario match
     */
    private generateReasoning;
    /**
     * Interpolate reasoning template with actual data values
     */
    private interpolateReasoningTemplate;
    /**
     * Describe a condition match in human-readable terms
     */
    private describeConditionMatch;
    /**
     * Extract sentiment score from data point
     */
    private extractSentimentScore;
    /**
     * Extract fundamental factors from data point
     */
    private extractFundamentalFactors;
    /**
     * Extract field value from nested data object (same as ScenarioCache)
     */
    private extractFieldValue;
    /**
     * Update processing time statistics
     */
    private updateProcessingStats;
    /**
     * Get processing statistics
     */
    getProcessingStats(): {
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
     * Check if processing time target is being met
     */
    isPerformanceTargetMet(): boolean;
    /**
     * Get focus stock prioritization status
     */
    getFocusStockStatus(): {
        focusStocks: string[];
        averageFocusStockTime: number;
        averageNonFocusStockTime: number;
        focusStockAdvantage: number;
    };
}
//# sourceMappingURL=FastPathSignalGenerator.d.ts.map