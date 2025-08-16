import { DataPoint } from '../interfaces/DataSource';
import { Recommendation } from '../interfaces/Recommendation';
import { StreamEvent, EventPriority, EventStatus } from '../interfaces/StreamEvent';
import { ScenarioCache, ScenarioCacheConfig } from './ScenarioCache';
import { FastPathSignalGenerator, FastPathConfig, FastPathResult } from './FastPathSignalGenerator';
import { ComprehensiveAnalysisEngine, ComprehensiveAnalysisConfig, ComprehensiveAnalysisResult } from './ComprehensiveAnalysisEngine';
import { v4 as uuidv4 } from 'uuid';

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
export class DualPathSignalProcessor {
  private scenarioCache: ScenarioCache;
  private fastPathGenerator: FastPathSignalGenerator;
  private comprehensiveEngine: ComprehensiveAnalysisEngine;
  private config: DualPathConfig;
  private eventHandlers: DualPathEventHandlers;
  
  // Processing state
  private pendingAnalysis: Map<string, Promise<ComprehensiveAnalysisResult>> = new Map();
  private relatedDataBuffer: Map<string, DataPoint[]> = new Map(); // symbol -> related data points
  private processingStats: Map<string, ProcessingMetrics[]> = new Map(); // symbol -> metrics history

  constructor(config: DualPathConfig, eventHandlers: DualPathEventHandlers = {}) {
    this.config = config;
    this.eventHandlers = eventHandlers;

    // Initialize components
    this.scenarioCache = new ScenarioCache(config.scenarioCache);
    this.fastPathGenerator = new FastPathSignalGenerator(this.scenarioCache, config.fastPath);
    this.comprehensiveEngine = new ComprehensiveAnalysisEngine(config.comprehensivePath);
  }

  /**
   * Process data point through dual-path architecture
   */
  async processDataPoint(dataPoint: DataPoint): Promise<DualPathResult> {
    const processingId = uuidv4();
    const startTime = Date.now();
    const streamEvents: StreamEvent[] = [];
    const isFocusStock = this.config.focusStocks.includes(dataPoint.symbol);

    // Create initial processing event
    const processingEvent = this.createStreamEvent(
      'analysis',
      dataPoint.symbol,
      `Processing ${dataPoint.type} data for ${dataPoint.symbol}`,
      {
        analysisType: 'dual_path',
        inputDataPoints: 1,
        confidence: dataPoint.confidence,
        processingTimeMs: 0,
        keyFindings: [`${dataPoint.type} data from ${dataPoint.source}`]
      },
      EventPriority.HIGH,
      EventStatus.PROCESSING
    );
    streamEvents.push(processingEvent);
    this.emitStreamEvent(processingEvent);

    try {
      // FAST PATH: Generate instant signal
      const fastPathStart = Date.now();
      const fastPathResult = await this.fastPathGenerator.generateSignal(dataPoint);
      const fastPathTime = Date.now() - fastPathStart;

      // Create fast path completion event
      const fastPathEvent = this.createStreamEvent(
        'analysis',
        dataPoint.symbol,
        fastPathResult.recommendation 
          ? `Fast signal: ${fastPathResult.recommendation.recommendation} (${(fastPathResult.recommendation.confidence * 100).toFixed(0)}% confidence)`
          : `Fast path: ${fastPathResult.skipReason}`,
        {
          analysisType: 'fast_path',
          inputDataPoints: 1,
          confidence: fastPathResult.recommendation?.confidence || 0,
          processingTimeMs: fastPathTime,
          keyFindings: fastPathResult.recommendation 
            ? [`${fastPathResult.recommendation.recommendation} recommendation generated`]
            : [`No recommendation: ${fastPathResult.skipReason}`]
        },
        fastPathResult.recommendation ? EventPriority.HIGH : EventPriority.MEDIUM,
        EventStatus.COMPLETED
      );
      streamEvents.push(fastPathEvent);
      this.emitStreamEvent(fastPathEvent);

      // Emit fast path result immediately if progressive enhancement is enabled
      if (this.config.enableProgressiveEnhancement && fastPathResult.recommendation) {
        this.eventHandlers.onFastPathComplete?.(fastPathResult, [fastPathEvent]);
      }

      // COMPREHENSIVE PATH: Start background analysis
      let comprehensiveAnalysisPending = true;
      let comprehensiveResult: ComprehensiveAnalysisResult | undefined;

      // Check if comprehensive analysis is already running for this symbol
      const existingAnalysis = this.pendingAnalysis.get(dataPoint.symbol);
      if (existingAnalysis) {
        // Wait for existing analysis or start new one
        try {
          comprehensiveResult = await Promise.race([
            existingAnalysis,
            new Promise<ComprehensiveAnalysisResult>((_, reject) => 
              setTimeout(() => reject(new Error('Existing analysis timeout')), 1000)
            )
          ]);
          comprehensiveAnalysisPending = false;
        } catch {
          // Start new analysis if existing one is taking too long
        }
      }

      if (!comprehensiveResult) {
        // Start comprehensive analysis
        const comprehensivePromise = this.startComprehensiveAnalysis(
          dataPoint, 
          processingId, 
          streamEvents
        );
        
        this.pendingAnalysis.set(dataPoint.symbol, comprehensivePromise);

        // If not using progressive enhancement, wait for comprehensive analysis
        if (!this.config.enableProgressiveEnhancement) {
          try {
            comprehensiveResult = await comprehensivePromise;
            comprehensiveAnalysisPending = false;
          } catch (error) {
            console.error('Comprehensive analysis failed:', error);
            this.eventHandlers.onError?.(error as Error, 'comprehensive_analysis');
          }
        } else {
          // Handle comprehensive analysis in background
          comprehensivePromise
            .then(result => {
              this.pendingAnalysis.delete(dataPoint.symbol);
              this.eventHandlers.onComprehensiveComplete?.(result, streamEvents);
            })
            .catch(error => {
              this.pendingAnalysis.delete(dataPoint.symbol);
              console.error('Background comprehensive analysis failed:', error);
              this.eventHandlers.onError?.(error as Error, 'background_comprehensive_analysis');
            });
        }
      }

      // Calculate metrics
      const totalTime = Date.now() - startTime;
      const metrics: ProcessingMetrics = {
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
      processingEvent.status = EventStatus.COMPLETED;
      processingEvent.durationMs = totalTime;
      this.emitStreamEvent(processingEvent);

      return {
        fastPath: fastPathResult,
        comprehensivePath: comprehensiveResult,
        streamEvents,
        metrics,
        comprehensiveAnalysisPending
      };

    } catch (error) {
      console.error('Dual-path processing error:', error);
      
      // Update processing event with failure
      processingEvent.status = EventStatus.FAILED;
      processingEvent.durationMs = Date.now() - startTime;
      this.emitStreamEvent(processingEvent);

      this.eventHandlers.onError?.(error as Error, 'dual_path_processing');
      
      throw error;
    }
  }

  /**
   * Start comprehensive analysis in background
   */
  private async startComprehensiveAnalysis(
    dataPoint: DataPoint,
    processingId: string,
    streamEvents: StreamEvent[]
  ): Promise<ComprehensiveAnalysisResult> {
    const comprehensiveStart = Date.now();

    // Create comprehensive analysis start event
    const comprehensiveStartEvent = this.createStreamEvent(
      'analysis',
      dataPoint.symbol,
      `Starting comprehensive analysis for ${dataPoint.symbol}`,
      {
        analysisType: 'comprehensive',
        inputDataPoints: 1,
        confidence: 0,
        processingTimeMs: 0,
        keyFindings: ['Comprehensive analysis initiated']
      },
      EventPriority.MEDIUM,
      EventStatus.PROCESSING
    );
    streamEvents.push(comprehensiveStartEvent);
    this.emitStreamEvent(comprehensiveStartEvent);

    // Collect related data points
    const relatedDataPoints = await this.collectRelatedDataPoints(dataPoint);

    // Perform comprehensive analysis
    const comprehensiveResult = await this.comprehensiveEngine.performAnalysis(
      dataPoint,
      relatedDataPoints
    );

    const comprehensiveTime = Date.now() - comprehensiveStart;

    // Create comprehensive analysis completion event
    const comprehensiveCompleteEvent = this.createStreamEvent(
      'analysis',
      dataPoint.symbol,
      comprehensiveResult.recommendation
        ? `Comprehensive analysis: ${comprehensiveResult.recommendation.recommendation} (${(comprehensiveResult.recommendation.confidence * 100).toFixed(0)}% confidence)`
        : `Comprehensive analysis: ${comprehensiveResult.skipReason}`,
      {
        analysisType: 'comprehensive',
        inputDataPoints: 1 + relatedDataPoints.length,
        confidence: comprehensiveResult.recommendation?.confidence || 0,
        processingTimeMs: comprehensiveTime,
        keyFindings: comprehensiveResult.componentsExecuted
      },
      comprehensiveResult.recommendation ? EventPriority.HIGH : EventPriority.MEDIUM,
      EventStatus.COMPLETED
    );
    streamEvents.push(comprehensiveCompleteEvent);
    this.emitStreamEvent(comprehensiveCompleteEvent);

    return comprehensiveResult;
  }

  /**
   * Collect related data points for comprehensive analysis
   */
  private async collectRelatedDataPoints(dataPoint: DataPoint): Promise<DataPoint[]> {
    const relatedData = this.relatedDataBuffer.get(dataPoint.symbol) || [];
    
    // Filter for recent and relevant data points
    const cutoffTime = new Date(Date.now() - this.config.relatedDataTimeout);
    const relevantData = relatedData.filter(dp => 
      dp.timestamp > cutoffTime && 
      dp.source !== dataPoint.source // Avoid duplicate sources
    );

    return relevantData;
  }

  /**
   * Add related data point to buffer
   */
  addRelatedDataPoint(dataPoint: DataPoint): void {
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
  private createStreamEvent(
    type: StreamEvent['type'],
    symbol: string | undefined,
    description: string,
    details: any,
    priority: EventPriority,
    status: EventStatus
  ): StreamEvent {
    const event: StreamEvent = {
      id: uuidv4(),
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
  private emitStreamEvent(event: StreamEvent): void {
    this.eventHandlers.onStreamEvent?.(event);
  }

  /**
   * Update processing statistics
   */
  private updateProcessingStats(symbol: string, metrics: ProcessingMetrics): void {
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
  } {
    let totalFastPathTime = 0;
    let totalComprehensivePathTime = 0;
    let totalFastPathCount = 0;
    let totalComprehensivePathCount = 0;
    let fastPathTargetMet = 0;
    let comprehensivePathTargetMet = 0;
    let totalDataPoints = 0;

    const stockStats: Record<string, any> = {};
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

        if (metric.fastPathTargetMet) fastPathTargetMet++;
        if (metric.comprehensivePathTargetMet) comprehensivePathTargetMet++;
        totalDataPoints += metric.dataPointsProcessed;

        // Focus stock performance tracking
        if (isFocusStock) {
          focusStockFastPathTime += metric.fastPathTime;
          if (metric.comprehensivePathTime) {
            focusStockComprehensivePathTime += metric.comprehensivePathTime;
          }
          focusStockCount++;
        } else {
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
  isPerformanceTargetMet(): {
    fastPath: boolean;
    comprehensivePath: boolean;
    overall: boolean;
  } {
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
  cleanup(): void {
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