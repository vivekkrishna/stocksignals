import { DataPoint } from '../interfaces/DataSource';
import { RecommendationType } from '../interfaces/Recommendation';
/**
 * Scenario definition for pre-computed analysis
 */
export interface Scenario {
    /** Unique identifier for the scenario */
    id: string;
    /** Stock symbol this scenario applies to */
    symbol: string;
    /** Scenario type (earnings_beat, earnings_miss, guidance_raise, etc.) */
    type: 'earnings_beat' | 'earnings_miss' | 'earnings_inline' | 'guidance_raise' | 'guidance_lower' | 'analyst_upgrade' | 'analyst_downgrade';
    /** Conditions that must be met for this scenario to match */
    conditions: ScenarioCondition[];
    /** Pre-computed recommendation for this scenario */
    recommendation: RecommendationType;
    /** Base confidence score for this scenario */
    baseConfidence: number;
    /** Reasoning template for this scenario */
    reasoningTemplate: string;
    /** When this scenario was last updated */
    lastUpdated: Date;
    /** Historical accuracy of this scenario */
    historicalAccuracy?: number;
    /** Additional metadata */
    metadata?: Record<string, unknown>;
}
/**
 * Condition that must be met for scenario matching
 */
export interface ScenarioCondition {
    /** Field to check (e.g., 'eps.beat_percentage', 'revenue.surprise') */
    field: string;
    /** Operator for comparison */
    operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'contains' | 'range';
    /** Value(s) to compare against */
    value: number | string | [number, number];
    /** Weight of this condition in scenario matching */
    weight: number;
}
/**
 * Result of scenario matching
 */
export interface ScenarioMatch {
    /** The matched scenario */
    scenario: Scenario;
    /** Match confidence (0-1) based on how well conditions were met */
    matchConfidence: number;
    /** Details about which conditions matched */
    matchDetails: ConditionMatch[];
    /** Overall confidence combining scenario confidence and match confidence */
    overallConfidence: number;
}
/**
 * Details about individual condition matching
 */
export interface ConditionMatch {
    /** The condition that was evaluated */
    condition: ScenarioCondition;
    /** Whether the condition was met */
    matched: boolean;
    /** Actual value found in the data */
    actualValue: unknown;
    /** How closely the condition was met (0-1) */
    matchStrength: number;
}
/**
 * Configuration for scenario cache
 */
export interface ScenarioCacheConfig {
    /** Focus stocks to prioritize */
    focusStocks: string[];
    /** Maximum number of scenarios to cache per stock */
    maxScenariosPerStock: number;
    /** TTL for cached scenarios in milliseconds */
    scenarioTTL: number;
    /** Minimum confidence threshold for scenario matching */
    minMatchConfidence: number;
    /** Enable automatic scenario learning */
    enableLearning: boolean;
}
/**
 * High-performance scenario cache for instant signal generation
 * Supports pre-computed scenarios for common market events
 */
export declare class ScenarioCache {
    private scenarios;
    private config;
    private matchHistory;
    constructor(config: ScenarioCacheConfig);
    /**
     * Initialize default scenarios for focus stocks
     */
    private initializeDefaultScenarios;
    /**
     * Create default scenarios for a stock
     */
    private createDefaultScenariosForStock;
    /**
     * Find matching scenarios for given data point
     */
    findMatchingScenarios(dataPoint: DataPoint): ScenarioMatch[];
    /**
     * Evaluate a single scenario against data point
     */
    private evaluateScenario;
    /**
     * Evaluate a single condition against data
     */
    private evaluateCondition;
    /**
     * Extract field value from nested data object
     */
    private extractFieldValue;
    /**
     * Add or update a scenario
     */
    addScenario(scenario: Scenario): void;
    /**
     * Get all scenarios for a stock
     */
    getScenariosForStock(symbol: string): Scenario[];
    /**
     * Update scenario historical accuracy based on performance
     */
    updateScenarioAccuracy(scenarioId: string, wasAccurate: boolean): void;
    /**
     * Get cache statistics
     */
    getStats(): {
        totalScenarios: number;
        scenariosByStock: Record<string, number>;
        recentMatches: number;
        averageConfidence: number;
    };
    /**
     * Clear expired scenarios
     */
    clearExpiredScenarios(): void;
}
//# sourceMappingURL=ScenarioCache.d.ts.map