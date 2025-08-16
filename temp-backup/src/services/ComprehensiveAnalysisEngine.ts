import { DataPoint } from '../interfaces/DataSource';
import { Recommendation, RecommendationType, ReasoningDetail, TechnicalFactors, SentimentFactors, FundamentalFactors } from '../interfaces/Recommendation';
import { v4 as uuidv4 } from 'uuid';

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
export class ComprehensiveAnalysisEngine {
  private config: ComprehensiveAnalysisConfig;
  private historicalPatterns: Map<string, HistoricalPattern[]> = new Map(); // symbol -> patterns
  private processingStats: Map<string, number[]> = new Map(); // component -> processing times

  constructor(config: ComprehensiveAnalysisConfig) {
    this.config = config;
    this.initializeHistoricalPatterns();
  }

  /**
   * Perform comprehensive analysis on data point
   */
  async performAnalysis(dataPoint: DataPoint, relatedDataPoints: DataPoint[] = []): Promise<ComprehensiveAnalysisResult> {
    const startTime = Date.now();
    const componentsExecuted: string[] = [];

    try {
      // Step 1: Data Reconciliation (if enabled and multiple sources available)
      let reconciliationResults: DataReconciliationResult | undefined;
      if (this.config.enableDataReconciliation && relatedDataPoints.length > 0) {
        const reconciliationStart = Date.now();
        reconciliationResults = await this.performDataReconciliation(dataPoint, relatedDataPoints);
        componentsExecuted.push('data_reconciliation');
        this.updateComponentStats('data_reconciliation', Date.now() - reconciliationStart);
      }

      // Step 2: Historical Pattern Analysis (if enabled)
      let historicalPatterns: HistoricalPattern[] = [];
      if (this.config.enableHistoricalAnalysis) {
        const patternStart = Date.now();
        historicalPatterns = await this.analyzeHistoricalPatterns(dataPoint);
        componentsExecuted.push('historical_analysis');
        this.updateComponentStats('historical_analysis', Date.now() - patternStart);
      }

      // Step 3: Advanced Sentiment Analysis (if enabled)
      let sentimentAnalysis: AdvancedSentimentResult | undefined;
      if (this.config.enableAdvancedSentiment) {
        const sentimentStart = Date.now();
        sentimentAnalysis = await this.performAdvancedSentimentAnalysis(dataPoint, relatedDataPoints);
        componentsExecuted.push('sentiment_analysis');
        this.updateComponentStats('sentiment_analysis', Date.now() - sentimentStart);
      }

      // Step 4: Technical Analysis
      const technicalStart = Date.now();
      const technicalFactors = await this.performTechnicalAnalysis(dataPoint);
      componentsExecuted.push('technical_analysis');
      this.updateComponentStats('technical_analysis', Date.now() - technicalStart);

      // Step 5: Fundamental Analysis
      const fundamentalStart = Date.now();
      const fundamentalFactors = await this.performFundamentalAnalysis(dataPoint, reconciliationResults);
      componentsExecuted.push('fundamental_analysis');
      this.updateComponentStats('fundamental_analysis', Date.now() - fundamentalStart);

      // Step 6: Generate Comprehensive Recommendation
      const recommendationStart = Date.now();
      const recommendation = await this.generateComprehensiveRecommendation(
        dataPoint,
        technicalFactors,
        sentimentAnalysis,
        fundamentalFactors,
        historicalPatterns,
        reconciliationResults
      );
      componentsExecuted.push('recommendation_generation');
      this.updateComponentStats('recommendation_generation', Date.now() - recommendationStart);

      const processingTime = Date.now() - startTime;

      // Check if recommendation meets confidence threshold
      if (recommendation && recommendation.confidence < this.config.minConfidence) {
        return {
          recommendation: undefined,
          processingTime,
          componentsExecuted,
          historicalPatterns,
          reconciliationResults,
          sentimentAnalysis,
          skipReason: `Confidence ${recommendation.confidence.toFixed(2)} below threshold ${this.config.minConfidence}`
        };
      }

      return {
        recommendation,
        processingTime,
        componentsExecuted,
        historicalPatterns,
        reconciliationResults,
        sentimentAnalysis,
        skipReason: undefined
      };

    } catch (error) {
      console.error('Comprehensive analysis error:', error);
      return {
        recommendation: undefined,
        processingTime: Date.now() - startTime,
        componentsExecuted,
        historicalPatterns: [],
        reconciliationResults: undefined,
        sentimentAnalysis: undefined,
        skipReason: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Perform data reconciliation across multiple sources
   */
  private async performDataReconciliation(
    primaryDataPoint: DataPoint, 
    relatedDataPoints: DataPoint[]
  ): Promise<DataReconciliationResult> {
    const allDataPoints = [primaryDataPoint, ...relatedDataPoints];
    const sources = [...new Set(allDataPoints.map(dp => dp.source))];
    const conflicts: DataConflict[] = [];
    const reconciledData: Record<string, unknown> = {};

    // Define fields to reconcile based on data type
    const fieldsToReconcile = this.getReconciliationFields(primaryDataPoint.type);

    for (const field of fieldsToReconcile) {
      const values: Record<string, unknown> = {};
      const timestamps: Record<string, Date> = {};
      const confidences: Record<string, number> = {};

      // Collect values from all sources
      for (const dataPoint of allDataPoints) {
        const value = this.extractFieldValue(field, dataPoint.data);
        if (value !== undefined && value !== null) {
          values[dataPoint.source] = value;
          timestamps[dataPoint.source] = dataPoint.timestamp;
          confidences[dataPoint.source] = dataPoint.confidence;
        }
      }

      // Check for conflicts
      const uniqueValues = [...new Set(Object.values(values))];
      if (uniqueValues.length > 1) {
        // Conflict detected
        const conflict = this.resolveDataConflict(field, values, timestamps, confidences);
        conflicts.push(conflict);
        reconciledData[field] = conflict.resolvedValue;
      } else if (uniqueValues.length === 1) {
        // No conflict
        reconciledData[field] = uniqueValues[0];
      }
    }

    // Calculate overall quality score
    const totalFields = fieldsToReconcile.length;
    const conflictedFields = conflicts.length;
    const highSeverityConflicts = conflicts.filter(c => c.severity === 'high').length;
    
    let qualityScore = 1.0;
    if (totalFields > 0) {
      qualityScore -= (conflictedFields / totalFields) * 0.3; // Reduce by 30% for conflicts
      qualityScore -= (highSeverityConflicts / totalFields) * 0.2; // Additional reduction for high severity
    }

    return {
      sources,
      conflicts,
      reconciledData,
      qualityScore: Math.max(qualityScore, 0)
    };
  }

  /**
   * Resolve data conflict between sources
   */
  private resolveDataConflict(
    field: string,
    values: Record<string, unknown>,
    timestamps: Record<string, Date>,
    confidences: Record<string, number>
  ): DataConflict {
    const sources = Object.keys(values);
    let resolvedValue: unknown;
    let resolution: DataConflict['resolution'];
    let severity: DataConflict['severity'] = 'low';

    // Determine severity based on value differences
    if (typeof Object.values(values)[0] === 'number') {
      const numValues = Object.values(values).map(v => Number(v));
      const max = Math.max(...numValues);
      const min = Math.min(...numValues);
      const range = max - min;
      const average = numValues.reduce((sum, val) => sum + val, 0) / numValues.length;
      const relativeRange = range / Math.abs(average);

      if (relativeRange > 0.1) severity = 'high';
      else if (relativeRange > 0.05) severity = 'medium';
    } else {
      // For non-numeric values, consider any conflict medium severity
      severity = 'medium';
    }

    // Resolution strategy
    if (severity === 'high') {
      // For high severity conflicts, use most reliable source
      const mostReliableSource = sources.reduce((best, current) => 
        (confidences[current] || 0) > (confidences[best] || 0) ? current : best
      );
      resolvedValue = values[mostReliableSource];
      resolution = 'most_reliable_source';
    } else if (typeof Object.values(values)[0] === 'number') {
      // For numeric values, use weighted average
      let weightedSum = 0;
      let totalWeight = 0;
      for (const source of sources) {
        const weight = confidences[source] || 0;
        weightedSum += Number(values[source]) * weight;
        totalWeight += weight;
      }
      resolvedValue = totalWeight > 0 ? weightedSum / totalWeight : Object.values(values)[0];
      resolution = 'average';
    } else {
      // For non-numeric values, use latest timestamp
      const latestSource = sources.reduce((latest, current) => 
        (timestamps[current] || new Date(0)) > (timestamps[latest] || new Date(0)) ? current : latest
      );
      resolvedValue = values[latestSource];
      resolution = 'latest_timestamp';
    }

    return {
      field,
      values,
      severity,
      resolution,
      resolvedValue
    };
  }

  /**
   * Analyze historical patterns for similar events
   */
  private async analyzeHistoricalPatterns(dataPoint: DataPoint): Promise<HistoricalPattern[]> {
    const stockPatterns = this.historicalPatterns.get(dataPoint.symbol) || [];
    const relevantPatterns: HistoricalPattern[] = [];

    for (const pattern of stockPatterns) {
      if (this.isPatternRelevant(pattern, dataPoint)) {
        relevantPatterns.push(pattern);
      }
    }

    // Sort by confidence (descending)
    relevantPatterns.sort((a, b) => b.confidence - a.confidence);

    return relevantPatterns.slice(0, 3); // Return top 3 most relevant patterns
  }

  /**
   * Perform advanced sentiment analysis
   */
  private async performAdvancedSentimentAnalysis(
    dataPoint: DataPoint, 
    relatedDataPoints: DataPoint[]
  ): Promise<AdvancedSentimentResult> {
    const allDataPoints = [dataPoint, ...relatedDataPoints];
    
    // Analyze sentiment by category
    const categoryBreakdown = {
      earnings: 0,
      guidance: 0,
      analyst: 0,
      news: 0
    };

    let totalSentiment = 0;
    let sentimentCount = 0;
    const keyDrivers: string[] = [];

    for (const dp of allDataPoints) {
      const sentiment = this.extractSentimentFromDataPoint(dp);
      if (sentiment !== 0) {
        totalSentiment += sentiment;
        sentimentCount++;

        // Categorize sentiment
        switch (dp.type) {
          case 'earnings':
            categoryBreakdown.earnings += sentiment;
            if (Math.abs(sentiment) > 0.5) {
              keyDrivers.push(`Earnings ${sentiment > 0 ? 'beat' : 'miss'}`);
            }
            break;
          case 'guidance':
            categoryBreakdown.guidance += sentiment;
            if (Math.abs(sentiment) > 0.5) {
              keyDrivers.push(`Guidance ${sentiment > 0 ? 'raised' : 'lowered'}`);
            }
            break;
          case 'news':
            categoryBreakdown.news += sentiment;
            if (Math.abs(sentiment) > 0.5 && dp.data && typeof dp.data === 'object') {
              const data = dp.data as any;
              if (data.title) {
                keyDrivers.push(`News: ${data.title.substring(0, 50)}...`);
              }
            }
            break;
        }
      }
    }

    const overallSentiment = sentimentCount > 0 ? totalSentiment / sentimentCount : 0;

    // Determine trend (simplified - would need historical data in real implementation)
    const trend: 'improving' | 'declining' | 'stable' = 
      overallSentiment > 0.3 ? 'improving' :
      overallSentiment < -0.3 ? 'declining' : 'stable';

    // Calculate confidence based on data quality and consistency
    const confidence = Math.min(
      0.7 + (sentimentCount / 10) * 0.2, // More data points = higher confidence
      1.0
    );

    return {
      overallSentiment,
      categoryBreakdown,
      trend,
      keyDrivers: keyDrivers.slice(0, 5), // Top 5 drivers
      confidence
    };
  }

  /**
   * Perform technical analysis
   */
  private async performTechnicalAnalysis(dataPoint: DataPoint): Promise<TechnicalFactors> {
    // Simplified technical analysis - in real implementation would use market data
    return {
      rsi: {
        value: 50 + (Math.random() - 0.5) * 40, // Simulated RSI
        signal: Math.random() > 0.7 ? 'overbought' : Math.random() < 0.3 ? 'oversold' : 'neutral'
      },
      macd: {
        value: (Math.random() - 0.5) * 2,
        signal: (Math.random() - 0.5) * 2,
        histogram: (Math.random() - 0.5) * 1,
        trend: Math.random() > 0.6 ? 'bullish' : Math.random() < 0.4 ? 'bearish' : 'neutral'
      },
      movingAverages: {
        sma20: 100 + (Math.random() - 0.5) * 20,
        sma50: 100 + (Math.random() - 0.5) * 20,
        position: Math.random() > 0.5 ? 'above' : 'below'
      },
      bollingerBands: {
        upper: 110,
        middle: 100,
        lower: 90,
        position: Math.random() > 0.7 ? 'above_upper' : Math.random() < 0.3 ? 'below_lower' : 'within_bands'
      }
    };
  }

  /**
   * Perform fundamental analysis
   */
  private async performFundamentalAnalysis(
    dataPoint: DataPoint, 
    reconciliationResults?: DataReconciliationResult
  ): Promise<FundamentalFactors> {
    // Use reconciled data if available, otherwise use original data
    const data = reconciliationResults?.reconciledData || dataPoint.data;

    if (dataPoint.type === 'earnings' && data && typeof data === 'object') {
      const earningsData = data as any;
      
      return {
        peRatio: {
          current: 25 + (Math.random() - 0.5) * 10, // Simulated P/E
          sectorAverage: 22,
          comparison: Math.random() > 0.5 ? 'overvalued' : 'undervalued'
        },
        earnings: {
          lastQuarter: {
            actual: earningsData.eps?.actual || 0,
            expected: earningsData.eps?.estimate || 0,
            surprise: earningsData.eps?.surprise || 0
          },
          growth: earningsData.eps?.beat_percentage || 0
        },
        revenue: {
          current: earningsData.revenue?.actual || 0,
          growth: earningsData.revenue?.beat_percentage || 0,
          guidance: earningsData.guidance?.revenue_guidance ? 1 : 0
        }
      };
    }

    // Default fundamental factors
    return {
      peRatio: { current: 20, sectorAverage: 22, comparison: 'fair' },
      earnings: { lastQuarter: { actual: 0, expected: 0, surprise: 0 }, growth: 0 },
      revenue: { current: 0, growth: 0 }
    };
  }

  /**
   * Generate comprehensive recommendation
   */
  private async generateComprehensiveRecommendation(
    dataPoint: DataPoint,
    technicalFactors: TechnicalFactors,
    sentimentAnalysis: AdvancedSentimentResult | undefined,
    fundamentalFactors: FundamentalFactors,
    historicalPatterns: HistoricalPattern[],
    reconciliationResults: DataReconciliationResult | undefined
  ): Promise<Recommendation> {
    const now = new Date();

    // Calculate recommendation based on multiple factors
    const recommendation = this.calculateRecommendation(
      dataPoint,
      technicalFactors,
      sentimentAnalysis,
      fundamentalFactors,
      historicalPatterns
    );

    // Calculate confidence
    const confidence = this.calculateComprehensiveConfidence(
      dataPoint,
      sentimentAnalysis,
      historicalPatterns,
      reconciliationResults
    );

    // Generate detailed reasoning
    const reasoning = this.generateComprehensiveReasoning(
      dataPoint,
      technicalFactors,
      sentimentAnalysis,
      fundamentalFactors,
      historicalPatterns,
      reconciliationResults
    );

    return {
      id: uuidv4(),
      symbol: dataPoint.symbol,
      recommendation,
      confidence,
      reasoning,
      timestamp: now,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000), // 30 minutes expiry for comprehensive analysis
      factors: {
        technical: technicalFactors,
        sentiment: sentimentAnalysis ? {
          overallSentiment: sentimentAnalysis.overallSentiment,
          newsSentiment: {
            score: sentimentAnalysis.categoryBreakdown.news,
            articleCount: 1,
            sources: [dataPoint.source]
          },
          analystSentiment: {
            score: sentimentAnalysis.categoryBreakdown.analyst,
            upgradeDowngradeCount: 1
          }
        } : {
          overallSentiment: 0,
          newsSentiment: { score: 0, articleCount: 0, sources: [] }
        },
        fundamental: fundamentalFactors
      },
      timeHorizon: 'medium'
    };
  }

  // Helper methods...

  private initializeHistoricalPatterns(): void {
    // Initialize with some sample historical patterns
    // In real implementation, this would load from database
  }

  private getReconciliationFields(dataType: string): string[] {
    switch (dataType) {
      case 'earnings':
        return ['eps.actual', 'eps.estimate', 'revenue.actual', 'revenue.estimate'];
      case 'news':
        return ['sentiment', 'title'];
      case 'guidance':
        return ['price_target.current', 'rating.current'];
      default:
        return [];
    }
  }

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

  private isPatternRelevant(pattern: HistoricalPattern, dataPoint: DataPoint): boolean {
    // Simple relevance check - in real implementation would be more sophisticated
    return pattern.type.includes(dataPoint.type);
  }

  private extractSentimentFromDataPoint(dataPoint: DataPoint): number {
    if (dataPoint.type === 'news' && dataPoint.data && typeof dataPoint.data === 'object') {
      const data = dataPoint.data as any;
      if (data.sentiment === 'positive') return 0.7;
      if (data.sentiment === 'negative') return -0.7;
    }
    
    if (dataPoint.type === 'earnings' && dataPoint.data && typeof dataPoint.data === 'object') {
      const data = dataPoint.data as any;
      if (data.overall_beat === 'beat') return 0.6;
      if (data.overall_beat === 'miss') return -0.6;
    }
    
    return 0;
  }

  private calculateRecommendation(
    dataPoint: DataPoint,
    technicalFactors: TechnicalFactors,
    sentimentAnalysis: AdvancedSentimentResult | undefined,
    fundamentalFactors: FundamentalFactors,
    historicalPatterns: HistoricalPattern[]
  ): RecommendationType {
    let score = 0;

    // Sentiment factor (40% weight)
    if (sentimentAnalysis) {
      score += sentimentAnalysis.overallSentiment * 0.4;
    }

    // Technical factor (30% weight)
    if (technicalFactors.macd.trend === 'bullish') score += 0.3;
    if (technicalFactors.macd.trend === 'bearish') score -= 0.3;

    // Fundamental factor (20% weight)
    if (fundamentalFactors.earnings.growth > 5) score += 0.2;
    if (fundamentalFactors.earnings.growth < -5) score -= 0.2;

    // Historical patterns (10% weight)
    if (historicalPatterns.length > 0) {
      const avgPatternConfidence = historicalPatterns.reduce((sum, p) => sum + p.confidence, 0) / historicalPatterns.length;
      score += (avgPatternConfidence - 0.5) * 0.1;
    }

    if (score > 0.3) return 'BUY';
    if (score < -0.3) return 'SELL';
    return 'HOLD';
  }

  private calculateComprehensiveConfidence(
    dataPoint: DataPoint,
    sentimentAnalysis: AdvancedSentimentResult | undefined,
    historicalPatterns: HistoricalPattern[],
    reconciliationResults: DataReconciliationResult | undefined
  ): number {
    let confidence = 0.7; // Base confidence

    // Data quality factor
    confidence += dataPoint.confidence * 0.2;

    // Sentiment analysis confidence
    if (sentimentAnalysis) {
      confidence += sentimentAnalysis.confidence * 0.1;
    }

    // Historical pattern confidence
    if (historicalPatterns.length > 0) {
      const avgPatternConfidence = historicalPatterns.reduce((sum, p) => sum + p.confidence, 0) / historicalPatterns.length;
      confidence += avgPatternConfidence * 0.1;
    }

    // Data reconciliation quality
    if (reconciliationResults) {
      confidence += reconciliationResults.qualityScore * 0.1;
    }

    return Math.min(confidence, 1.0);
  }

  private generateComprehensiveReasoning(
    dataPoint: DataPoint,
    technicalFactors: TechnicalFactors,
    sentimentAnalysis: AdvancedSentimentResult | undefined,
    fundamentalFactors: FundamentalFactors,
    historicalPatterns: HistoricalPattern[],
    reconciliationResults: DataReconciliationResult | undefined
  ): ReasoningDetail[] {
    const reasoning: ReasoningDetail[] = [];

    // Primary data analysis
    reasoning.push({
      category: 'primary_analysis',
      description: `Analysis of ${dataPoint.type} data from ${dataPoint.source}`,
      weight: 0.3,
      supportingData: {
        dataType: dataPoint.type,
        source: dataPoint.source,
        confidence: dataPoint.confidence
      }
    });

    // Sentiment analysis
    if (sentimentAnalysis) {
      reasoning.push({
        category: 'sentiment',
        description: `Market sentiment is ${sentimentAnalysis.trend} with ${sentimentAnalysis.keyDrivers.length} key drivers`,
        weight: 0.25,
        supportingData: {
          overallSentiment: sentimentAnalysis.overallSentiment,
          trend: sentimentAnalysis.trend,
          keyDrivers: sentimentAnalysis.keyDrivers
        }
      });
    }

    // Technical analysis
    reasoning.push({
      category: 'technical',
      description: `Technical indicators show ${technicalFactors.macd.trend} trend with RSI at ${technicalFactors.rsi.value.toFixed(0)}`,
      weight: 0.2,
      supportingData: {
        macdTrend: technicalFactors.macd.trend,
        rsiValue: technicalFactors.rsi.value,
        rsiSignal: technicalFactors.rsi.signal
      }
    });

    // Fundamental analysis
    if (dataPoint.type === 'earnings') {
      reasoning.push({
        category: 'fundamental',
        description: `Earnings growth of ${fundamentalFactors.earnings.growth.toFixed(1)}% with revenue growth of ${fundamentalFactors.revenue.growth.toFixed(1)}%`,
        weight: 0.15,
        supportingData: {
          earningsGrowth: fundamentalFactors.earnings.growth,
          revenueGrowth: fundamentalFactors.revenue.growth
        }
      });
    }

    // Historical patterns
    if (historicalPatterns.length > 0) {
      reasoning.push({
        category: 'historical',
        description: `${historicalPatterns.length} similar historical patterns found with average confidence ${(historicalPatterns.reduce((sum, p) => sum + p.confidence, 0) / historicalPatterns.length).toFixed(2)}`,
        weight: 0.1,
        supportingData: {
          patternCount: historicalPatterns.length,
          patterns: historicalPatterns.map(p => ({ id: p.id, type: p.type, confidence: p.confidence }))
        }
      });
    }

    return reasoning;
  }

  private updateComponentStats(component: string, processingTime: number): void {
    const stats = this.processingStats.get(component) || [];
    stats.push(processingTime);
    
    // Keep only last 100 measurements
    if (stats.length > 100) {
      stats.shift();
    }
    
    this.processingStats.set(component, stats);
  }

  /**
   * Get processing statistics for all components
   */
  getProcessingStats(): Record<string, { avg: number; max: number; count: number }> {
    const stats: Record<string, { avg: number; max: number; count: number }> = {};

    for (const [component, times] of this.processingStats.entries()) {
      const avg = times.reduce((sum, time) => sum + time, 0) / times.length;
      const max = Math.max(...times);
      
      stats[component] = { avg, max, count: times.length };
    }

    return stats;
  }
}