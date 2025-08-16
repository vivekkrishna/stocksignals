import { DataPoint } from '../interfaces/DataSource';
import { Recommendation } from '../interfaces/Recommendation';
/**
 * Configuration for comprehensive analysis
 */
export interface ComprehensiveAnalysisConfig {
    /** Focus stocks that get enhanced analysis */
    focusStocks: string[];
    /** Maximum processing time in milliseconds (target 2-6s) */
    maxProcessingTime: number;
    /** Enable historical pattern analysis */
    enableHistoricalAnalysis: boolean;
    /** Enable cross-source data reconciliation */
    enableDataReconciliation: boolean;
    /** Enable advanced sentiment analysis */
    enableAdvancedSentiment: boolean;
    /** Minimum confidence for comprehensive recommendations */
    minConfidence: number;
}
/**
 * Historical pattern data
 */
export interface HistoricalPattern {
    /** Pattern identifier */
    id: string;
    /** Stock symbol */
    symbol: string;
    /** Pattern type */
    type: 'earnings_reaction' | 'news_reaction' | 'analyst_reaction';
    /** Historical outcomes */
    outcomes: PatternOutcome[];
    /** Pattern confidence based on historical accuracy */
    confidence: number;
    /** Last updated timestamp */
    lastUpdated: Date;
}
/**
 * Individual pattern outcome
 */
export interface PatternOutcome {
    /** When this outcome occurred */
    timestamp: Date;
    /** Market reaction (price change %) */
    priceReaction: number;
    /** Time to reaction (minutes) */
    reactionTime: number;
    /** Whether the reaction was sustained (24h) */
    sustained: boolean;
    /** Context data */
    context: Record<string, unknown>;
}
/**
 * Result of comprehensive analysis
 */
export interface ComprehensiveAnalysisResult {
    /** Enhanced recommendation */
    recommendation: Recommendation | undefined;
    /** Processing time in milliseconds */
    processingTime: number;
    /** Analysis components that were executed */
    componentsExecuted: string[];
    /** Historical patterns found */
    historicalPatterns: HistoricalPattern[];
    /** Data reconciliation results */
    reconciliationResults: DataReconciliationResult | undefined;
    /** Advanced sentiment analysis */
    sentimentAnalysis: AdvancedSentimentResult | undefined;
    /** Reason if no recommendation was generated */
    skipReason: string | undefined;
}
/**
 * Data reconciliation result
 */
export interface DataReconciliationResult {
    /** Sources that were reconciled */
    sources: string[];
    /** Conflicts detected */
    conflicts: DataConflict[];
    /** Final reconciled values */
    reconciledData: Record<string, unknown>;
    /** Overall data quality score */
    qualityScore: number;
}
/**
 * Data conflict information
 */
export interface DataConflict {
    /** Field that has conflicting values */
    field: string;
    /** Conflicting values by source */
    values: Record<string, unknown>;
    /** Severity of the conflict */
    severity: 'low' | 'medium' | 'high';
    /** Resolution method used */
    resolution: 'most_reliable_source' | 'average' | 'latest_timestamp' | 'manual_review';
    /** Final resolved value */
    resolvedValue: unknown;
}
/**
 * Advanced sentiment analysis result
 */
export interface AdvancedSentimentResult {
    /** Overall sentiment score (-1 to 1) */
    overallSentiment: number;
    /** Sentiment by category */
    categoryBreakdown: {
        earnings: number;
        guidance: number;
        analyst: number;
        news: number;
    };
    /** Sentiment trend over time */
    trend: 'improving' | 'declining' | 'stable';
    /** Key sentiment drivers */
    keyDrivers: string[];
    /** Confidence in sentiment analysis */
    confidence: number;
}
/**
 * Comprehensive analysis engine for detailed recommendations (2-6 seconds)
 * Performs deep analysis including historical patterns, data reconciliation, and advanced sentiment
 */
export declare class ComprehensiveAnalysisEngine {
    private config;
    private historicalPatterns;
    private processingStats;
    constructor(config: ComprehensiveAnalysisConfig);
    /**
     * Perform comprehensive analysis on data point
     */
    performAnalysis(dataPoint: DataPoint, relatedDataPoints?: DataPoint[]): Promise<ComprehensiveAnalysisResult>;
    /**
     * Perform data reconciliation across multiple sources
     */
    private performDataReconciliation;
    /**
     * Resolve data conflict between sources
     */
    private resolveDataConflict;
    /**
     * Analyze historical patterns for similar events
     */
    private analyzeHistoricalPatterns;
    /**
     * Perform advanced sentiment analysis
     */
    private performAdvancedSentimentAnalysis;
    /**
     * Perform technical analysis
     */
    private performTechnicalAnalysis;
    /**
     * Perform fundamental analysis
     */
    private performFundamentalAnalysis;
    /**
     * Generate comprehensive recommendation
     */
    private generateComprehensiveRecommendation;
    private initializeHistoricalPatterns;
    private getReconciliationFields;
    private extractFieldValue;
    private isPatternRelevant;
    private extractSentimentFromDataPoint;
    private calculateRecommendation;
    private calculateComprehensiveConfidence;
    private generateComprehensiveReasoning;
    private updateComponentStats;
    /**
     * Get processing statistics for all components
     */
    getProcessingStats(): Record<string, {
        avg: number;
        max: number;
        count: number;
    }>;
}
//# sourceMappingURL=ComprehensiveAnalysisEngine.d.ts.map