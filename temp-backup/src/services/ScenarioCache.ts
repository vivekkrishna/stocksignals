import { DataPoint } from '../interfaces/DataSource';
import { Recommendation, RecommendationType } from '../interfaces/Recommendation';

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
export class ScenarioCache {
  private scenarios: Map<string, Scenario[]> = new Map(); // symbol -> scenarios
  private config: ScenarioCacheConfig;
  private matchHistory: Map<string, ScenarioMatch[]> = new Map(); // symbol -> recent matches

  constructor(config: ScenarioCacheConfig) {
    this.config = config;
    this.initializeDefaultScenarios();
  }

  /**
   * Initialize default scenarios for focus stocks
   */
  private initializeDefaultScenarios(): void {
    this.config.focusStocks.forEach(symbol => {
      this.scenarios.set(symbol, this.createDefaultScenariosForStock(symbol));
    });
  }

  /**
   * Create default scenarios for a stock
   */
  private createDefaultScenariosForStock(symbol: string): Scenario[] {
    const now = new Date();
    
    return [
      // Strong Earnings Beat
      {
        id: `${symbol}_strong_earnings_beat`,
        symbol,
        type: 'earnings_beat',
        conditions: [
          { field: 'eps.beat_percentage', operator: 'gte', value: 5, weight: 0.4 },
          { field: 'revenue.beat_percentage', operator: 'gte', value: 2, weight: 0.3 },
          { field: 'overall_beat', operator: 'eq', value: 'beat', weight: 0.3 }
        ],
        recommendation: 'BUY',
        baseConfidence: 0.85,
        reasoningTemplate: 'Strong earnings beat: EPS beat by {eps.beat_percentage}%, revenue beat by {revenue.beat_percentage}%',
        lastUpdated: now,
        historicalAccuracy: 0.78
      },
      
      // Moderate Earnings Beat
      {
        id: `${symbol}_moderate_earnings_beat`,
        symbol,
        type: 'earnings_beat',
        conditions: [
          { field: 'eps.beat_percentage', operator: 'range', value: [1, 5], weight: 0.4 },
          { field: 'revenue.beat_percentage', operator: 'gte', value: 0, weight: 0.3 },
          { field: 'overall_beat', operator: 'eq', value: 'beat', weight: 0.3 }
        ],
        recommendation: 'BUY',
        baseConfidence: 0.72,
        reasoningTemplate: 'Moderate earnings beat: EPS beat by {eps.beat_percentage}%, revenue performance {revenue.beat_percentage}%',
        lastUpdated: now,
        historicalAccuracy: 0.65
      },
      
      // Earnings Miss
      {
        id: `${symbol}_earnings_miss`,
        symbol,
        type: 'earnings_miss',
        conditions: [
          { field: 'eps.beat_percentage', operator: 'lt', value: -2, weight: 0.4 },
          { field: 'overall_beat', operator: 'eq', value: 'miss', weight: 0.6 }
        ],
        recommendation: 'SELL',
        baseConfidence: 0.80,
        reasoningTemplate: 'Earnings miss: EPS missed by {eps.beat_percentage}%, concerning fundamentals',
        lastUpdated: now,
        historicalAccuracy: 0.72
      },
      
      // Inline Earnings with Guidance Raise
      {
        id: `${symbol}_inline_guidance_raise`,
        symbol,
        type: 'guidance_raise',
        conditions: [
          { field: 'eps.beat_percentage', operator: 'range', value: [-1, 1], weight: 0.3 },
          { field: 'guidance', operator: 'contains', value: 'raised', weight: 0.7 }
        ],
        recommendation: 'BUY',
        baseConfidence: 0.75,
        reasoningTemplate: 'Inline earnings but raised guidance indicates future strength',
        lastUpdated: now,
        historicalAccuracy: 0.68
      },
      
      // Analyst Upgrade
      {
        id: `${symbol}_analyst_upgrade`,
        symbol,
        type: 'analyst_upgrade',
        conditions: [
          { field: 'rating.direction', operator: 'eq', value: 'upgrade', weight: 0.5 },
          { field: 'price_target.change_percentage', operator: 'gte', value: 5, weight: 0.5 }
        ],
        recommendation: 'BUY',
        baseConfidence: 0.70,
        reasoningTemplate: 'Analyst upgrade with {price_target.change_percentage}% price target increase',
        lastUpdated: now,
        historicalAccuracy: 0.62
      },
      
      // Analyst Downgrade
      {
        id: `${symbol}_analyst_downgrade`,
        symbol,
        type: 'analyst_downgrade',
        conditions: [
          { field: 'rating.direction', operator: 'eq', value: 'downgrade', weight: 0.5 },
          { field: 'price_target.change_percentage', operator: 'lte', value: -5, weight: 0.5 }
        ],
        recommendation: 'SELL',
        baseConfidence: 0.68,
        reasoningTemplate: 'Analyst downgrade with {price_target.change_percentage}% price target decrease',
        lastUpdated: now,
        historicalAccuracy: 0.58
      }
    ];
  }

  /**
   * Find matching scenarios for given data point
   */
  findMatchingScenarios(dataPoint: DataPoint): ScenarioMatch[] {
    const stockScenarios = this.scenarios.get(dataPoint.symbol) || [];
    const matches: ScenarioMatch[] = [];

    for (const scenario of stockScenarios) {
      const match = this.evaluateScenario(scenario, dataPoint);
      if (match && match.matchConfidence >= this.config.minMatchConfidence) {
        matches.push(match);
      }
    }

    // Sort by overall confidence (descending)
    matches.sort((a, b) => b.overallConfidence - a.overallConfidence);

    // Store match history for learning
    if (matches.length > 0) {
      const history = this.matchHistory.get(dataPoint.symbol) || [];
      history.push(...matches);
      // Keep only recent matches (last 100)
      if (history.length > 100) {
        history.splice(0, history.length - 100);
      }
      this.matchHistory.set(dataPoint.symbol, history);
    }

    return matches;
  }

  /**
   * Evaluate a single scenario against data point
   */
  private evaluateScenario(scenario: Scenario, dataPoint: DataPoint): ScenarioMatch | null {
    const conditionMatches: ConditionMatch[] = [];
    let totalWeight = 0;
    let matchedWeight = 0;

    for (const condition of scenario.conditions) {
      const match = this.evaluateCondition(condition, dataPoint.data);
      conditionMatches.push(match);
      
      totalWeight += condition.weight;
      if (match.matched) {
        matchedWeight += condition.weight * match.matchStrength;
      }
    }

    if (totalWeight === 0) return null;

    const matchConfidence = matchedWeight / totalWeight;
    
    // Require at least some conditions to match
    if (matchConfidence < 0.3) return null;

    // Calculate overall confidence
    const dataSourceConfidence = dataPoint.confidence || 0.8;
    const historicalAccuracy = scenario.historicalAccuracy || 0.7;
    
    const overallConfidence = (
      scenario.baseConfidence * 0.4 +
      matchConfidence * 0.3 +
      dataSourceConfidence * 0.2 +
      historicalAccuracy * 0.1
    );

    return {
      scenario,
      matchConfidence,
      matchDetails: conditionMatches,
      overallConfidence: Math.min(overallConfidence, 1.0)
    };
  }

  /**
   * Evaluate a single condition against data
   */
  private evaluateCondition(condition: ScenarioCondition, data: unknown): ConditionMatch {
    const actualValue = this.extractFieldValue(condition.field, data);
    let matched = false;
    let matchStrength = 0;

    if (actualValue !== undefined && actualValue !== null) {
      switch (condition.operator) {
        case 'gt':
          matched = Number(actualValue) > Number(condition.value);
          matchStrength = matched ? 1.0 : 0.0;
          break;
          
        case 'gte':
          matched = Number(actualValue) >= Number(condition.value);
          matchStrength = matched ? 1.0 : 0.0;
          break;
          
        case 'lt':
          matched = Number(actualValue) < Number(condition.value);
          matchStrength = matched ? 1.0 : 0.0;
          break;
          
        case 'lte':
          matched = Number(actualValue) <= Number(condition.value);
          matchStrength = matched ? 1.0 : 0.0;
          break;
          
        case 'eq':
          matched = actualValue === condition.value;
          matchStrength = matched ? 1.0 : 0.0;
          break;
          
        case 'contains':
          matched = String(actualValue).toLowerCase().includes(String(condition.value).toLowerCase());
          matchStrength = matched ? 1.0 : 0.0;
          break;
          
        case 'range':
          if (Array.isArray(condition.value) && condition.value.length === 2) {
            const numValue = Number(actualValue);
            const [min, max] = condition.value;
            matched = numValue >= min && numValue <= max;
            
            // Calculate match strength based on how close to center of range
            if (matched) {
              const center = (min + max) / 2;
              const distance = Math.abs(numValue - center);
              const maxDistance = (max - min) / 2;
              matchStrength = 1.0 - (distance / maxDistance);
            }
          }
          break;
      }
    }

    return {
      condition,
      matched,
      actualValue,
      matchStrength
    };
  }

  /**
   * Extract field value from nested data object
   */
  private extractFieldValue(fieldPath: string, data: unknown): unknown {
    if (!data || typeof data !== 'object') return undefined;

    const parts = fieldPath.split('.');
    let current: any = data;

    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return undefined;
      }
    }

    return current;
  }

  /**
   * Add or update a scenario
   */
  addScenario(scenario: Scenario): void {
    const stockScenarios = this.scenarios.get(scenario.symbol) || [];
    
    // Remove existing scenario with same ID
    const filteredScenarios = stockScenarios.filter(s => s.id !== scenario.id);
    
    // Add new scenario
    filteredScenarios.push(scenario);
    
    // Limit scenarios per stock
    if (filteredScenarios.length > this.config.maxScenariosPerStock) {
      // Remove oldest scenarios
      filteredScenarios.sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
      filteredScenarios.splice(this.config.maxScenariosPerStock);
    }
    
    this.scenarios.set(scenario.symbol, filteredScenarios);
  }

  /**
   * Get all scenarios for a stock
   */
  getScenariosForStock(symbol: string): Scenario[] {
    return this.scenarios.get(symbol) || [];
  }

  /**
   * Update scenario historical accuracy based on performance
   */
  updateScenarioAccuracy(scenarioId: string, wasAccurate: boolean): void {
    for (const [symbol, stockScenarios] of this.scenarios.entries()) {
      const scenario = stockScenarios.find(s => s.id === scenarioId);
      if (scenario) {
        // Simple moving average update
        const currentAccuracy = scenario.historicalAccuracy || 0.7;
        const alpha = 0.1; // Learning rate
        scenario.historicalAccuracy = currentAccuracy * (1 - alpha) + (wasAccurate ? 1 : 0) * alpha;
        scenario.lastUpdated = new Date();
        break;
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    totalScenarios: number;
    scenariosByStock: Record<string, number>;
    recentMatches: number;
    averageConfidence: number;
  } {
    let totalScenarios = 0;
    const scenariosByStock: Record<string, number> = {};
    let totalMatches = 0;
    let totalConfidence = 0;

    for (const [symbol, stockScenarios] of this.scenarios.entries()) {
      totalScenarios += stockScenarios.length;
      scenariosByStock[symbol] = stockScenarios.length;
    }

    for (const [symbol, matches] of this.matchHistory.entries()) {
      totalMatches += matches.length;
      totalConfidence += matches.reduce((sum, match) => sum + match.overallConfidence, 0);
    }

    return {
      totalScenarios,
      scenariosByStock,
      recentMatches: totalMatches,
      averageConfidence: totalMatches > 0 ? totalConfidence / totalMatches : 0
    };
  }

  /**
   * Clear expired scenarios
   */
  clearExpiredScenarios(): void {
    const now = new Date();
    const expirationTime = now.getTime() - this.config.scenarioTTL;

    for (const [symbol, stockScenarios] of this.scenarios.entries()) {
      const validScenarios = stockScenarios.filter(
        scenario => scenario.lastUpdated.getTime() > expirationTime
      );
      
      if (validScenarios.length !== stockScenarios.length) {
        this.scenarios.set(symbol, validScenarios);
      }
    }
  }
}