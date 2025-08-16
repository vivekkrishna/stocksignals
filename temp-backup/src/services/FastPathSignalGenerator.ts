import { DataPoint } from '../interfaces/DataSource';
import { Recommendation, RecommendationType, ReasoningDetail } from '../interfaces/Recommendation';
import { ScenarioCache, ScenarioMatch } from './ScenarioCache';
import { v4 as uuidv4 } from 'uuid';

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
export class FastPathSignalGenerator {
  private scenarioCache: ScenarioCache;
  private config: FastPathConfig;
  private processingStats: Map<string, number[]> = new Map(); // symbol -> processing times

  constructor(scenarioCache: ScenarioCache, config: FastPathConfig) {
    this.scenarioCache = scenarioCache;
    this.config = config;
  }

  /**
   * Generate instant signal from data point using scenario matching
   */
  async generateSignal(dataPoint: DataPoint): Promise<FastPathResult> {
    const startTime = Date.now();
    const isFocusStock = this.config.focusStocks.includes(dataPoint.symbol);

    try {
      // Find matching scenarios
      const scenarioMatches = this.scenarioCache.findMatchingScenarios(dataPoint);
      
      if (scenarioMatches.length === 0) {
        return {
          processingTime: Date.now() - startTime,
          isFocusStock,
          scenarioMatches: [],
          skipReason: 'No matching scenarios found'
        };
      }

      // Select best scenario match
      const bestMatch = scenarioMatches[0];
      if (!bestMatch) {
        return {
          processingTime: Date.now() - startTime,
          isFocusStock,
          scenarioMatches: [],
          skipReason: 'No valid scenario match found'
        };
      }
      
      // Apply focus stock confidence boost
      let finalConfidence = bestMatch.overallConfidence;
      if (isFocusStock && this.config.enableFocusStockBoost) {
        finalConfidence = Math.min(finalConfidence + this.config.focusStockBoost, 1.0);
      }

      // Check if confidence meets threshold
      if (finalConfidence < this.config.minConfidence) {
        return {
          processingTime: Date.now() - startTime,
          isFocusStock,
          scenarioMatches,
          skipReason: `Confidence ${finalConfidence.toFixed(2)} below threshold ${this.config.minConfidence}`
        };
      }

      // Generate recommendation
      const recommendation = this.createRecommendation(dataPoint, bestMatch, finalConfidence);
      
      const processingTime = Date.now() - startTime;
      
      // Track processing time stats
      this.updateProcessingStats(dataPoint.symbol, processingTime);

      return {
        recommendation,
        processingTime,
        isFocusStock,
        scenarioMatches
      };

    } catch (error) {
      console.error('Fast path signal generation error:', error);
      return {
        processingTime: Date.now() - startTime,
        isFocusStock,
        scenarioMatches: [],
        skipReason: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Create recommendation from scenario match
   */
  private createRecommendation(
    dataPoint: DataPoint, 
    scenarioMatch: ScenarioMatch, 
    finalConfidence: number
  ): Recommendation {
    const scenario = scenarioMatch.scenario;
    const now = new Date();

    // Generate reasoning from scenario template and match details
    const reasoning = this.generateReasoning(dataPoint, scenarioMatch);
    
    // Create technical factors (simplified for fast path)
    const technicalFactors = {
      rsi: { value: 50, signal: 'neutral' as const },
      macd: { value: 0, signal: 0, histogram: 0, trend: 'neutral' as const },
      movingAverages: { sma20: 0, sma50: 0, position: 'above' as const },
      bollingerBands: { upper: 0, middle: 0, lower: 0, position: 'within_bands' as const }
    };

    // Create sentiment factors from data
    const sentimentFactors = {
      overallSentiment: this.extractSentimentScore(dataPoint),
      newsSentiment: {
        score: this.extractSentimentScore(dataPoint),
        articleCount: 1,
        sources: [dataPoint.source]
      }
    };

    // Create fundamental factors from earnings data
    const fundamentalFactors = this.extractFundamentalFactors(dataPoint);

    return {
      id: uuidv4(),
      symbol: dataPoint.symbol,
      recommendation: scenario.recommendation,
      confidence: finalConfidence,
      reasoning,
      timestamp: now,
      expiresAt: new Date(now.getTime() + 5 * 60 * 1000), // 5 minutes expiry for fast path
      factors: {
        technical: technicalFactors,
        sentiment: sentimentFactors,
        fundamental: fundamentalFactors
      },
      timeHorizon: 'short'
    };
  }

  /**
   * Generate reasoning details from scenario match
   */
  private generateReasoning(dataPoint: DataPoint, scenarioMatch: ScenarioMatch): ReasoningDetail[] {
    const reasoning: ReasoningDetail[] = [];
    const scenario = scenarioMatch.scenario;

    // Primary reasoning from scenario
    const primaryReason = this.interpolateReasoningTemplate(
      scenario.reasoningTemplate, 
      dataPoint.data
    );

    reasoning.push({
      category: 'scenario_match',
      description: primaryReason,
      weight: 0.6,
      supportingData: {
        scenarioId: scenario.id,
        matchConfidence: scenarioMatch.matchConfidence,
        scenarioType: scenario.type
      }
    });

    // Add condition-specific reasoning
    const strongMatches = scenarioMatch.matchDetails.filter(
      match => match.matched && match.matchStrength > 0.8
    );

    strongMatches.forEach((match, index) => {
      if (index < 2) { // Limit to top 2 conditions
        reasoning.push({
          category: 'condition_match',
          description: this.describeConditionMatch(match),
          weight: 0.2,
          supportingData: {
            field: match.condition.field,
            actualValue: match.actualValue,
            expectedValue: match.condition.value,
            matchStrength: match.matchStrength
          }
        });
      }
    });

    // Add data source confidence
    reasoning.push({
      category: 'data_quality',
      description: `High-quality data from ${dataPoint.source} (confidence: ${(dataPoint.confidence * 100).toFixed(0)}%)`,
      weight: 0.2,
      supportingData: {
        source: dataPoint.source,
        confidence: dataPoint.confidence,
        timestamp: dataPoint.timestamp
      }
    });

    return reasoning;
  }

  /**
   * Interpolate reasoning template with actual data values
   */
  private interpolateReasoningTemplate(template: string, data: unknown): string {
    let result = template;
    
    // Find all {field.path} patterns and replace with actual values
    const placeholderRegex = /\{([^}]+)\}/g;
    let match;
    
    while ((match = placeholderRegex.exec(template)) !== null) {
      const fieldPath = match[1];
      if (!fieldPath) continue;
      const value = this.extractFieldValue(fieldPath, data);
      
      if (value !== undefined && value !== null) {
        let displayValue: string;
        
        if (typeof value === 'number') {
          displayValue = value % 1 === 0 ? value.toString() : value.toFixed(1);
        } else {
          displayValue = String(value);
        }
        
        result = result.replace(match[0], displayValue);
      }
    }
    
    return result;
  }

  /**
   * Describe a condition match in human-readable terms
   */
  private describeConditionMatch(match: any): string {
    const field = match.condition.field;
    const operator = match.condition.operator;
    const expectedValue = match.condition.value;
    const actualValue = match.actualValue;

    switch (operator) {
      case 'gte':
        return `${field} (${actualValue}) meets minimum threshold of ${expectedValue}`;
      case 'gt':
        return `${field} (${actualValue}) exceeds ${expectedValue}`;
      case 'lte':
        return `${field} (${actualValue}) below maximum of ${expectedValue}`;
      case 'lt':
        return `${field} (${actualValue}) under ${expectedValue}`;
      case 'eq':
        return `${field} matches expected value (${actualValue})`;
      case 'range':
        if (Array.isArray(expectedValue)) {
          return `${field} (${actualValue}) within expected range ${expectedValue[0]}-${expectedValue[1]}`;
        }
        return `${field} (${actualValue}) in expected range`;
      case 'contains':
        return `${field} contains "${expectedValue}"`;
      default:
        return `${field} condition met`;
    }
  }

  /**
   * Extract sentiment score from data point
   */
  private extractSentimentScore(dataPoint: DataPoint): number {
    if (dataPoint.type === 'news' && dataPoint.data && typeof dataPoint.data === 'object') {
      const data = dataPoint.data as any;
      if (data.sentiment) {
        switch (data.sentiment) {
          case 'positive': return 0.7;
          case 'negative': return -0.7;
          default: return 0;
        }
      }
    }
    
    if (dataPoint.type === 'earnings' && dataPoint.data && typeof dataPoint.data === 'object') {
      const data = dataPoint.data as any;
      if (data.overall_beat === 'beat') return 0.6;
      if (data.overall_beat === 'miss') return -0.6;
    }
    
    return 0; // Neutral
  }

  /**
   * Extract fundamental factors from data point
   */
  private extractFundamentalFactors(dataPoint: DataPoint): any {
    const defaultFactors = {
      peRatio: { current: 0, sectorAverage: 0, comparison: 'fair' as const },
      earnings: { lastQuarter: { actual: 0, expected: 0, surprise: 0 }, growth: 0 },
      revenue: { current: 0, growth: 0 }
    };

    if (dataPoint.type === 'earnings' && dataPoint.data && typeof dataPoint.data === 'object') {
      const data = dataPoint.data as any;
      
      if (data.eps && data.revenue) {
        return {
          peRatio: defaultFactors.peRatio,
          earnings: {
            lastQuarter: {
              actual: data.eps.actual || 0,
              expected: data.eps.estimate || 0,
              surprise: data.eps.surprise || 0
            },
            growth: data.eps.beat_percentage || 0
          },
          revenue: {
            current: data.revenue.actual || 0,
            growth: data.revenue.beat_percentage || 0,
            guidance: data.guidance?.revenue_guidance ? 1 : undefined
          }
        };
      }
    }

    return defaultFactors;
  }

  /**
   * Extract field value from nested data object (same as ScenarioCache)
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
   * Update processing time statistics
   */
  private updateProcessingStats(symbol: string, processingTime: number): void {
    const stats = this.processingStats.get(symbol) || [];
    stats.push(processingTime);
    
    // Keep only last 100 measurements
    if (stats.length > 100) {
      stats.shift();
    }
    
    this.processingStats.set(symbol, stats);
  }

  /**
   * Get processing statistics
   */
  getProcessingStats(): {
    averageProcessingTime: number;
    maxProcessingTime: number;
    processingTimesByStock: Record<string, { avg: number; max: number; count: number }>;
    focusStockPerformance: Record<string, number>;
  } {
    let totalTime = 0;
    let totalCount = 0;
    let maxTime = 0;
    const processingTimesByStock: Record<string, { avg: number; max: number; count: number }> = {};
    const focusStockPerformance: Record<string, number> = {};

    for (const [symbol, times] of this.processingStats.entries()) {
      const avg = times.reduce((sum, time) => sum + time, 0) / times.length;
      const max = Math.max(...times);
      
      processingTimesByStock[symbol] = { avg, max, count: times.length };
      
      if (this.config.focusStocks.includes(symbol)) {
        focusStockPerformance[symbol] = avg;
      }
      
      totalTime += times.reduce((sum, time) => sum + time, 0);
      totalCount += times.length;
      maxTime = Math.max(maxTime, max);
    }

    return {
      averageProcessingTime: totalCount > 0 ? totalTime / totalCount : 0,
      maxProcessingTime: maxTime,
      processingTimesByStock,
      focusStockPerformance
    };
  }

  /**
   * Check if processing time target is being met
   */
  isPerformanceTargetMet(): boolean {
    const stats = this.getProcessingStats();
    return stats.averageProcessingTime <= this.config.maxProcessingTime;
  }

  /**
   * Get focus stock prioritization status
   */
  getFocusStockStatus(): {
    focusStocks: string[];
    averageFocusStockTime: number;
    averageNonFocusStockTime: number;
    focusStockAdvantage: number;
  } {
    const stats = this.getProcessingStats();
    
    let focusStockTotalTime = 0;
    let focusStockCount = 0;
    let nonFocusStockTotalTime = 0;
    let nonFocusStockCount = 0;

    for (const [symbol, stockStats] of Object.entries(stats.processingTimesByStock)) {
      if (this.config.focusStocks.includes(symbol)) {
        focusStockTotalTime += stockStats.avg * stockStats.count;
        focusStockCount += stockStats.count;
      } else {
        nonFocusStockTotalTime += stockStats.avg * stockStats.count;
        nonFocusStockCount += stockStats.count;
      }
    }

    const avgFocusTime = focusStockCount > 0 ? focusStockTotalTime / focusStockCount : 0;
    const avgNonFocusTime = nonFocusStockCount > 0 ? nonFocusStockTotalTime / nonFocusStockCount : 0;
    
    return {
      focusStocks: this.config.focusStocks,
      averageFocusStockTime: avgFocusTime,
      averageNonFocusStockTime: avgNonFocusTime,
      focusStockAdvantage: avgNonFocusTime > 0 ? (avgNonFocusTime - avgFocusTime) / avgNonFocusTime : 0
    };
  }
}