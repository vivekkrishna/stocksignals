import { injectable, inject } from 'inversify';
import { 
  MultiSourceStreamManager, 
  MultiSourceConfig, 
  SourceRegistry,
  AggregatedDataPoint,
  DataPoint,
  ExtendedHealthStatus,
  HealthStatus,
  ISignalDataSource
} from '@stock-trading-assistant/common-utils';
import { TYPES } from '../../di/types';

interface StockSources {
  symbol: string;
  sources: Map<string, ISignalDataSource>;
  healthStatus: Map<string, ExtendedHealthStatus>;
}

@injectable()
export class MultiSourceStreamManagerImpl implements MultiSourceStreamManager {
  private config: MultiSourceConfig | null = null;
  private stockSources = new Map<string, StockSources>();
  private aggregatedDataCallback: ((data: AggregatedDataPoint) => void) | null = null;

  constructor(
    @inject(TYPES.SourceRegistry) private sourceRegistry: SourceRegistry
  ) {}

  /**
   * Load multi-source configuration
   */
  async loadConfiguration(config: MultiSourceConfig): Promise<void> {
    console.log('🔧 Loading multi-source configuration...');
    
    try {
      // Validate configuration
      this.validateConfiguration(config);
      
      // Store configuration
      this.config = config;
      
      // Initialize stock sources
      await this.initializeStockSources();
      
      console.log(`✅ Multi-source configuration loaded for ${Object.keys(config.streams).length} stocks`);
      
    } catch (error) {
      console.error('❌ Failed to load multi-source configuration:', error);
      throw error;
    }
  }

  /**
   * Subscribe to a stock across all configured sources
   */
  async subscribeToStock(symbol: string): Promise<void> {
    if (!this.config) {
      throw new Error('Configuration not loaded. Call loadConfiguration() first.');
    }

    const upperSymbol = symbol.toUpperCase();
    
    if (!this.config.streams[upperSymbol]) {
      throw new Error(`Stock ${upperSymbol} not configured in multi-source configuration`);
    }

    const stockSources = this.stockSources.get(upperSymbol);
    if (!stockSources) {
      throw new Error(`Stock sources not initialized for ${upperSymbol}`);
    }

    console.log(`📡 Subscribing to ${upperSymbol} across ${stockSources.sources.size} sources...`);

    const subscriptionPromises: Promise<void>[] = [];

    for (const [sourceName, dataSource] of stockSources.sources) {
      const subscriptionPromise = this.subscribeToSource(upperSymbol, sourceName, dataSource);
      subscriptionPromises.push(subscriptionPromise);
    }

    // Wait for all subscriptions to complete
    const results = await Promise.allSettled(subscriptionPromises);
    
    // Log results
    let successCount = 0;
    let failureCount = 0;
    
    results.forEach((result, index) => {
      const sourceName = Array.from(stockSources.sources.keys())[index];
      if (result.status === 'fulfilled') {
        successCount++;
        console.log(`✅ Successfully subscribed to ${upperSymbol} via ${sourceName}`);
      } else {
        failureCount++;
        console.error(`❌ Failed to subscribe to ${upperSymbol} via ${sourceName}:`, result.reason);
        this.updateSourceHealth(upperSymbol, sourceName, 'unhealthy');
      }
    });

    console.log(`📊 ${upperSymbol} subscription results: ${successCount} success, ${failureCount} failures`);

    if (successCount === 0) {
      throw new Error(`Failed to subscribe to ${upperSymbol} on any source`);
    }
  }

  /**
   * Unsubscribe from a stock across all sources
   */
  async unsubscribeFromStock(symbol: string): Promise<void> {
    const upperSymbol = symbol.toUpperCase();
    const stockSources = this.stockSources.get(upperSymbol);
    
    if (!stockSources) {
      console.warn(`⚠️ No sources found for ${upperSymbol}, nothing to unsubscribe`);
      return;
    }

    console.log(`📡 Unsubscribing from ${upperSymbol} across ${stockSources.sources.size} sources...`);

    const unsubscriptionPromises: Promise<void>[] = [];

    for (const [sourceName, dataSource] of stockSources.sources) {
      const unsubscriptionPromise = this.unsubscribeFromSource(upperSymbol, sourceName, dataSource);
      unsubscriptionPromises.push(unsubscriptionPromise);
    }

    // Wait for all unsubscriptions to complete
    await Promise.allSettled(unsubscriptionPromises);
    
    console.log(`✅ Unsubscribed from ${upperSymbol} across all sources`);
  }

  /**
   * Set callback for aggregated data
   */
  onAggregatedData(callback: (data: AggregatedDataPoint) => void): void {
    this.aggregatedDataCallback = callback;
    console.log('📝 Registered aggregated data callback');
  }

  /**
   * Get source health for a stock
   */
  getSourceHealth(symbol: string): Record<string, ExtendedHealthStatus> {
    const upperSymbol = symbol.toUpperCase();
    const stockSources = this.stockSources.get(upperSymbol);
    
    if (!stockSources) {
      return {};
    }

    const healthRecord: Record<string, ExtendedHealthStatus> = {};
    
    for (const [sourceName, health] of stockSources.healthStatus) {
      healthRecord[sourceName] = { ...health };
    }

    return healthRecord;
  }

  /**
   * Get overall system health
   */
  getOverallHealth(): Record<string, Record<string, ExtendedHealthStatus>> {
    const overallHealth: Record<string, Record<string, ExtendedHealthStatus>> = {};
    
    for (const [symbol, stockSources] of this.stockSources) {
      overallHealth[symbol] = this.getSourceHealth(symbol);
    }

    return overallHealth;
  }

  /**
   * Initialize stock sources based on configuration
   */
  private async initializeStockSources(): Promise<void> {
    if (!this.config) {
      throw new Error('Configuration not loaded');
    }

    console.log('🏗️ Initializing stock sources...');

    for (const [symbol, stockConfig] of Object.entries(this.config.streams)) {
      const stockSources: StockSources = {
        symbol,
        sources: new Map(),
        healthStatus: new Map()
      };

      // Create data source instances for each configured source
      for (const sourceConfig of stockConfig.sources) {
        try {
          const dataSource = this.sourceRegistry.createSource(sourceConfig.name);
          stockSources.sources.set(sourceConfig.name, dataSource);
          
          // Initialize health status
          stockSources.healthStatus.set(sourceConfig.name, {
            status: 'disconnected',
            lastUpdate: new Date(),
            uptime: 0,
            responseTime: 0,
            errorCount: 0
          });

          // Set up data source event handlers
          this.setupDataSourceHandlers(symbol, sourceConfig.name, dataSource);

          console.log(`✅ Initialized ${sourceConfig.name} for ${symbol}`);
          
        } catch (error) {
          console.error(`❌ Failed to initialize ${sourceConfig.name} for ${symbol}:`, error);
          // Continue with other sources even if one fails
        }
      }

      this.stockSources.set(symbol, stockSources);
      console.log(`📊 Initialized ${stockSources.sources.size} sources for ${symbol}`);
    }

    console.log(`✅ Stock sources initialized for ${this.stockSources.size} stocks`);
  }

  /**
   * Set up event handlers for a data source
   */
  private setupDataSourceHandlers(symbol: string, sourceName: string, dataSource: ISignalDataSource): void {
    // Handle signals from this source
    dataSource.onSignal((signal) => {
      this.handleDataFromSource(symbol, sourceName, {
        symbol: signal.symbol,
        timestamp: new Date(),
        type: 'news', // TODO: Determine type from signal
        data: signal,
        source: sourceName,
        confidence: signal.confidence
      });
    });

    // Handle connection status changes
    dataSource.onConnectionStatusChange((status) => {
      this.updateSourceHealth(symbol, sourceName, this.mapConnectionStatusToHealth(status));
    });
  }

  /**
   * Handle data from a specific source
   */
  private handleDataFromSource(symbol: string, sourceName: string, dataPoint: DataPoint): void {
    // Store in knowledge base for AI analysis
    this.ingestToKnowledgeBase(symbol, dataPoint);

    // For now, create a simple aggregated data point with single source
    // In the future, this will aggregate data from multiple sources
    const aggregatedData: AggregatedDataPoint = {
      symbol: dataPoint.symbol,
      timestamp: dataPoint.timestamp,
      type: dataPoint.type,
      sources: [dataPoint],
      primarySource: sourceName
    };

    // Update source health (successful data received)
    this.updateSourceHealth(symbol, sourceName, 'healthy');

    // Call aggregated data callback if registered
    if (this.aggregatedDataCallback) {
      this.aggregatedDataCallback(aggregatedData);
    }
  }

  /**
   * Ingest data to stock-specific knowledge base
   */
  private async ingestToKnowledgeBase(symbol: string, dataPoint: DataPoint): Promise<void> {
    try {
      // TODO: Inject StockKnowledgeService via DI
      // await this.knowledgeService.ingestNewsData(symbol, dataPoint);
      console.log(`📚 [TODO] Ingest to knowledge base: ${symbol} - ${dataPoint.type}`);
    } catch (error) {
      console.error(`❌ Failed to ingest to knowledge base for ${symbol}:`, error);
    }
  }

  /**
   * Subscribe to a specific source for a stock
   */
  private async subscribeToSource(symbol: string, sourceName: string, dataSource: ISignalDataSource): Promise<void> {
    try {
      await dataSource.connect();
      await dataSource.subscribe(symbol);
      this.updateSourceHealth(symbol, sourceName, 'healthy');
    } catch (error) {
      this.updateSourceHealth(symbol, sourceName, 'unhealthy');
      throw error;
    }
  }

  /**
   * Unsubscribe from a specific source for a stock
   */
  private async unsubscribeFromSource(symbol: string, sourceName: string, dataSource: ISignalDataSource): Promise<void> {
    try {
      await dataSource.unsubscribe(symbol);
    } catch (error) {
      console.error(`❌ Failed to unsubscribe from ${sourceName} for ${symbol}:`, error);
      // Don't throw - continue with other sources
    }
  }

  /**
   * Update source health status
   */
  private updateSourceHealth(symbol: string, sourceName: string, status: ExtendedHealthStatus['status']): void {
    const stockSources = this.stockSources.get(symbol);
    if (!stockSources) return;

    const currentHealth = stockSources.healthStatus.get(sourceName);
    if (!currentHealth) return;

    const updatedHealth: ExtendedHealthStatus = {
      ...currentHealth,
      status,
      lastUpdate: new Date()
    };

    if (status === 'unhealthy') {
      updatedHealth.errorCount++;
    }

    stockSources.healthStatus.set(sourceName, updatedHealth);
  }

  /**
   * Map connection status to health status
   */
  private mapConnectionStatusToHealth(connectionStatus: string): ExtendedHealthStatus['status'] {
    switch (connectionStatus) {
      case 'connected': return 'healthy';
      case 'connecting': return 'degraded';
      case 'reconnecting': return 'degraded';
      case 'disconnected': return 'disconnected';
      default: return 'unhealthy';
    }
  }

  /**
   * Validate configuration
   */
  private validateConfiguration(config: MultiSourceConfig): void {
    if (!config || !config.streams) {
      throw new Error('Invalid configuration: missing streams');
    }

    // Validate that all configured sources are available in the registry
    const availableSources = this.sourceRegistry.getAvailableSources();
    
    for (const [symbol, stockConfig] of Object.entries(config.streams)) {
      for (const sourceConfig of stockConfig.sources) {
        if (!this.sourceRegistry.hasSource(sourceConfig.name)) {
          throw new Error(
            `Unknown source "${sourceConfig.name}" for ${symbol}. Available sources: ${availableSources.join(', ')}`
          );
        }
      }
    }
  }
}