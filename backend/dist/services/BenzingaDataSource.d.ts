import { AbstractDataSource, DataSourceConfig } from './AbstractDataSource';
import { DataPoint } from '../interfaces/DataSource';
/**
 * Configuration specific to Benzinga data source
 */
export interface BenzingaConfig extends DataSourceConfig {
    /** Benzinga API key for authentication */
    apiKey: string;
    /** Focus stocks for server-side filtering (AAPL, TSLA, NVDA) */
    focusStocks: string[];
    /** Enable news stream */
    enableNewsStream?: boolean;
    /** Enable earnings stream */
    enableEarningsStream?: boolean;
    /** Enable analyst insights stream */
    enableAnalystStream?: boolean;
    /** WebSocket connection timeout in milliseconds */
    wsTimeout?: number;
    /** Calendar API endpoint for fallback */
    calendarApiUrl?: string;
}
/**
 * Benzinga multi-stream data source implementation
 * Provides real-time news, earnings, and analyst insights via WebSocket streams
 * with REST API fallback for reliability and pre-computation support
 */
export declare class BenzingaDataSource extends AbstractDataSource {
    private readonly benzingaConfig;
    private newsStream;
    private earningsStream;
    private analystStream;
    private streamConnections;
    private messageHandlers;
    private streamReconnectAttempts;
    constructor(config: BenzingaConfig);
    /**
     * Establish connection using WebSocket streams for real-time data
     */
    protected establishConnection(): Promise<void>;
    /**
     * Connect to Benzinga news stream with focus stock filtering
     */
    private connectNewsStream;
    /**
     * Connect to Benzinga earnings stream with focus stock filtering
     */
    private connectEarningsStream;
    /**
     * Connect to Benzinga analyst insights stream with focus stock filtering
     */
    private connectAnalystStream;
    /**
     * Handle news stream messages and convert to standardized DataPoint
     */
    private handleNewsMessage;
    /**
     * Handle earnings stream messages with structured data parsing
     */
    private handleEarningsMessage;
    /**
     * Handle analyst insights stream messages
     */
    private handleAnalystMessage;
    /**
     * Setup message handlers for different stream types
     */
    private setupMessageHandlers;
    /**
     * Handle stream disconnection and attempt reconnection
     */
    private handleStreamDisconnection;
    /**
     * Reconnect specific stream
     */
    private reconnectStream;
    /**
     * REST API fallback for when WebSocket connections fail
     */
    private fetchRecentNews;
    /**
     * Fetch earnings calendar for pre-computation
     */
    fetchEarningsCalendar(symbols: string[], dateFrom: Date): Promise<DataPoint[]>;
    /**
     * Perform disconnection from all streams
     */
    protected performDisconnection(): Promise<void>;
    /**
     * Subscribe to data for specified symbols (update focus stocks)
     */
    protected performSubscription(symbols: string[]): Promise<void>;
    /**
     * Perform health check by testing stream connections
     */
    protected performHealthCheck(): Promise<boolean>;
    /**
     * Detect guidance updates in news content
     */
    private detectGuidanceUpdate;
    /**
     * Analyze sentiment of news content
     */
    private analyzeSentiment;
    /**
     * Extract numerical metrics from news content
     */
    private extractMetrics;
    /**
     * Calculate beat percentage for earnings metrics
     */
    private calculateBeatPercentage;
    /**
     * Parse guidance ranges from earnings data
     */
    private parseGuidanceRanges;
    /**
     * Assess overall earnings beat/miss
     */
    private assessOverallBeat;
    /**
     * Calculate earnings impact score
     */
    private calculateEarningsImpact;
    /**
     * Get rating direction from analyst change
     */
    private getRatingDirection;
    /**
     * Assess analyst impact
     */
    private assessAnalystImpact;
    /**
     * Calculate confidence score for news messages
     */
    private calculateNewsConfidence;
    /**
     * Calculate confidence score for analyst messages
     */
    private calculateAnalystConfidence;
}
//# sourceMappingURL=BenzingaDataSource.d.ts.map