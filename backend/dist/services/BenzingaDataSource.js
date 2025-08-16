"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BenzingaDataSource = void 0;
const AbstractDataSource_1 = require("./AbstractDataSource");
const ws_1 = __importDefault(require("ws"));
/**
 * Benzinga multi-stream data source implementation
 * Provides real-time news, earnings, and analyst insights via WebSocket streams
 * with REST API fallback for reliability and pre-computation support
 */
class BenzingaDataSource extends AbstractDataSource_1.AbstractDataSource {
    constructor(config) {
        // Set up base configuration with Benzinga-specific defaults
        const baseConfig = {
            ...config,
            name: config.name || 'benzinga',
            connectionMethodOrder: [
                AbstractDataSource_1.ConnectionMethod.WEBSOCKET,
                AbstractDataSource_1.ConnectionMethod.HTTP_POLLING
            ],
            webSocketConfig: {
                url: 'wss://api.benzinga.com/api/v1/news/stream', // Primary stream
                timeout: config.wsTimeout || 30000,
                heartbeatInterval: 30000,
                maxQueueSize: 1000
            },
            focusStockConfig: {
                symbols: (config.focusStocks && config.focusStocks.length > 0) ? config.focusStocks : ['AAPL', 'TSLA', 'NVDA'],
                connectionPoolSize: 3,
                priorityWeight: 2
            }
        };
        super(baseConfig);
        this.streamConnections = new Map();
        this.messageHandlers = new Map();
        this.streamReconnectAttempts = new Map();
        // Store Benzinga-specific configuration
        this.benzingaConfig = {
            apiKey: config.apiKey,
            focusStocks: (config.focusStocks && config.focusStocks.length > 0) ? config.focusStocks : ['AAPL', 'TSLA', 'NVDA'],
            enableNewsStream: config.enableNewsStream !== false, // default true
            enableEarningsStream: config.enableEarningsStream !== false, // default true
            enableAnalystStream: config.enableAnalystStream !== false, // default true
            wsTimeout: config.wsTimeout || 30000,
            calendarApiUrl: config.calendarApiUrl || 'https://api.benzinga.com/api/v1/calendar',
            name: config.name || 'benzinga',
            httpConfig: config.httpConfig || {},
            connectionTimeout: config.connectionTimeout || 30000,
            healthCheckInterval: config.healthCheckInterval || 30000,
            maxReconnectAttempts: config.maxReconnectAttempts || 5,
            reconnectDelay: config.reconnectDelay || 5000,
            autoReconnect: config.autoReconnect !== false
        };
        this.setupMessageHandlers();
    }
    /**
     * Establish connection using WebSocket streams for real-time data
     */
    async establishConnection() {
        const focusStockFilter = this.benzingaConfig.focusStocks.join(',');
        // Connect to multiple Benzinga streams simultaneously
        const connectionPromises = [];
        if (this.benzingaConfig.enableNewsStream) {
            connectionPromises.push(this.connectNewsStream(focusStockFilter));
        }
        if (this.benzingaConfig.enableEarningsStream) {
            connectionPromises.push(this.connectEarningsStream(focusStockFilter));
        }
        if (this.benzingaConfig.enableAnalystStream) {
            connectionPromises.push(this.connectAnalystStream(focusStockFilter));
        }
        // Wait for all streams to connect
        await Promise.all(connectionPromises);
    }
    /**
     * Connect to Benzinga news stream with focus stock filtering
     */
    async connectNewsStream(focusStocks) {
        return new Promise((resolve, reject) => {
            const streamUrl = `wss://api.benzinga.com/api/v1/news/stream?token=${this.benzingaConfig.apiKey}&tickers=${focusStocks}`;
            this.newsStream = new ws_1.default(streamUrl);
            this.streamConnections.set('news', this.newsStream);
            this.streamReconnectAttempts.set('news', 0);
            const timeout = setTimeout(() => {
                reject(new Error('News stream connection timeout'));
            }, this.benzingaConfig.wsTimeout);
            this.newsStream.on('open', () => {
                clearTimeout(timeout);
                console.log('Benzinga news stream connected');
                resolve();
            });
            this.newsStream.on('error', (error) => {
                clearTimeout(timeout);
                console.error('News stream error:', error);
                reject(error);
            });
            this.newsStream.on('message', (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    this.handleNewsMessage(message);
                }
                catch (error) {
                    console.error('Failed to parse news message:', error);
                }
            });
            this.newsStream.on('close', () => {
                console.warn('News stream connection closed');
                this.handleStreamDisconnection('news');
            });
        });
    }
    /**
     * Connect to Benzinga earnings stream with focus stock filtering
     */
    async connectEarningsStream(focusStocks) {
        return new Promise((resolve, reject) => {
            const streamUrl = `wss://api.benzinga.com/api/v1/earnings/stream?token=${this.benzingaConfig.apiKey}&symbols=${focusStocks}`;
            this.earningsStream = new ws_1.default(streamUrl);
            this.streamConnections.set('earnings', this.earningsStream);
            this.streamReconnectAttempts.set('earnings', 0);
            const timeout = setTimeout(() => {
                reject(new Error('Earnings stream connection timeout'));
            }, this.benzingaConfig.wsTimeout);
            this.earningsStream.on('open', () => {
                clearTimeout(timeout);
                console.log('Benzinga earnings stream connected');
                resolve();
            });
            this.earningsStream.on('error', (error) => {
                clearTimeout(timeout);
                console.error('Earnings stream error:', error);
                reject(error);
            });
            this.earningsStream.on('message', (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    this.handleEarningsMessage(message);
                }
                catch (error) {
                    console.error('Failed to parse earnings message:', error);
                }
            });
            this.earningsStream.on('close', () => {
                console.warn('Earnings stream connection closed');
                this.handleStreamDisconnection('earnings');
            });
        });
    }
    /**
     * Connect to Benzinga analyst insights stream with focus stock filtering
     */
    async connectAnalystStream(focusStocks) {
        return new Promise((resolve, reject) => {
            const streamUrl = `wss://api.benzinga.com/api/v1/analyst-insights/stream?token=${this.benzingaConfig.apiKey}&symbols=${focusStocks}`;
            this.analystStream = new ws_1.default(streamUrl);
            this.streamConnections.set('analyst', this.analystStream);
            this.streamReconnectAttempts.set('analyst', 0);
            const timeout = setTimeout(() => {
                reject(new Error('Analyst stream connection timeout'));
            }, this.benzingaConfig.wsTimeout);
            this.analystStream.on('open', () => {
                clearTimeout(timeout);
                console.log('Benzinga analyst stream connected');
                resolve();
            });
            this.analystStream.on('error', (error) => {
                clearTimeout(timeout);
                console.error('Analyst stream error:', error);
                reject(error);
            });
            this.analystStream.on('message', (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    this.handleAnalystMessage(message);
                }
                catch (error) {
                    console.error('Failed to parse analyst message:', error);
                }
            });
            this.analystStream.on('close', () => {
                console.warn('Analyst stream connection closed');
                this.handleStreamDisconnection('analyst');
            });
        });
    }
    /**
     * Handle news stream messages and convert to standardized DataPoint
     */
    handleNewsMessage(message) {
        // Filter for focus stocks only
        const focusStockTickers = message.tickers.filter(ticker => this.benzingaConfig.focusStocks.includes(ticker));
        if (focusStockTickers.length === 0) {
            return; // Skip if no focus stocks mentioned
        }
        // Create DataPoint for each focus stock mentioned
        focusStockTickers.forEach(ticker => {
            const dataPoint = {
                symbol: ticker,
                timestamp: new Date(message.created),
                type: 'news',
                data: {
                    id: message.id,
                    title: message.title,
                    content: message.content,
                    author: message.author,
                    channels: message.channels,
                    tags: message.tags,
                    url: message.url,
                    // Analyze content for guidance updates
                    hasGuidanceUpdate: this.detectGuidanceUpdate(message.content, message.tags),
                    sentiment: this.analyzeSentiment(message.title, message.content),
                    // Extract key metrics if available
                    metrics: this.extractMetrics(message.content)
                },
                source: 'benzinga-news',
                confidence: this.calculateNewsConfidence(message),
                metadata: {
                    streamType: 'news',
                    allTickers: message.tickers,
                    channels: message.channels,
                    tags: message.tags
                }
            };
            this.emitDataPoint(dataPoint);
        });
    }
    /**
     * Handle earnings stream messages with structured data parsing
     */
    handleEarningsMessage(message) {
        // Only process focus stocks
        if (!this.benzingaConfig.focusStocks.includes(message.symbol)) {
            return;
        }
        const dataPoint = {
            symbol: message.symbol,
            timestamp: new Date(),
            type: 'earnings',
            data: {
                id: message.id,
                period: message.period,
                date: message.date,
                eps: {
                    actual: message.eps.actual,
                    estimate: message.eps.estimate,
                    prior: message.eps.prior,
                    beat_percentage: this.calculateBeatPercentage(message.eps.actual, message.eps.estimate),
                    surprise: message.eps.actual - message.eps.estimate
                },
                revenue: {
                    actual: message.revenue.actual,
                    estimate: message.revenue.estimate,
                    prior: message.revenue.prior,
                    beat_percentage: this.calculateBeatPercentage(message.revenue.actual, message.revenue.estimate),
                    surprise: message.revenue.actual - message.revenue.estimate
                },
                guidance: message.guidance ? {
                    eps_guidance: message.guidance.eps_guidance,
                    revenue_guidance: message.guidance.revenue_guidance,
                    guidance_ranges: this.parseGuidanceRanges(message.guidance)
                } : undefined,
                // Overall earnings assessment
                overall_beat: this.assessOverallBeat(message),
                impact_score: this.calculateEarningsImpact(message)
            },
            source: 'benzinga-earnings',
            confidence: 0.95, // High confidence for structured earnings data
            metadata: {
                streamType: 'earnings',
                period: message.period,
                hasGuidance: !!message.guidance
            }
        };
        this.emitDataPoint(dataPoint);
    }
    /**
     * Handle analyst insights stream messages
     */
    handleAnalystMessage(message) {
        // Only process focus stocks
        if (!this.benzingaConfig.focusStocks.includes(message.symbol)) {
            return;
        }
        const dataPoint = {
            symbol: message.symbol,
            timestamp: new Date(message.date),
            type: 'guidance', // Analyst insights are a form of guidance
            data: {
                id: message.id,
                analyst_firm: message.analyst_firm,
                analyst_name: message.analyst_name,
                action: message.action,
                rating: {
                    prior: message.rating_prior,
                    current: message.rating_current,
                    direction: this.getRatingDirection(message.rating_prior, message.rating_current)
                },
                price_target: {
                    prior: message.price_target_prior,
                    current: message.price_target_current,
                    change: message.price_target_current - message.price_target_prior,
                    change_percentage: this.calculateBeatPercentage(message.price_target_current, message.price_target_prior)
                },
                impact_assessment: this.assessAnalystImpact(message)
            },
            source: 'benzinga-analyst',
            confidence: this.calculateAnalystConfidence(message),
            metadata: {
                streamType: 'analyst',
                action: message.action,
                firm: message.analyst_firm
            }
        };
        this.emitDataPoint(dataPoint);
    }
    /**
     * Setup message handlers for different stream types
     */
    setupMessageHandlers() {
        this.messageHandlers.set('news', this.handleNewsMessage.bind(this));
        this.messageHandlers.set('earnings', this.handleEarningsMessage.bind(this));
        this.messageHandlers.set('analyst', this.handleAnalystMessage.bind(this));
    }
    /**
     * Handle stream disconnection and attempt reconnection
     */
    handleStreamDisconnection(streamType) {
        const attempts = this.streamReconnectAttempts.get(streamType) || 0;
        if (attempts < this.benzingaConfig.maxReconnectAttempts) {
            this.streamReconnectAttempts.set(streamType, attempts + 1);
            const delay = this.benzingaConfig.reconnectDelay * Math.pow(2, attempts);
            console.log(`Attempting to reconnect ${streamType} stream in ${delay}ms (attempt ${attempts + 1})`);
            setTimeout(() => {
                this.reconnectStream(streamType);
            }, delay);
        }
        else {
            console.error(`Max reconnection attempts reached for ${streamType} stream`);
            this.handleConnectionError(new Error(`${streamType} stream failed permanently`));
        }
    }
    /**
     * Reconnect specific stream
     */
    async reconnectStream(streamType) {
        try {
            const focusStockFilter = this.benzingaConfig.focusStocks.join(',');
            switch (streamType) {
                case 'news':
                    await this.connectNewsStream(focusStockFilter);
                    break;
                case 'earnings':
                    await this.connectEarningsStream(focusStockFilter);
                    break;
                case 'analyst':
                    await this.connectAnalystStream(focusStockFilter);
                    break;
            }
            this.streamReconnectAttempts.set(streamType, 0); // Reset on successful reconnection
            console.log(`Successfully reconnected ${streamType} stream`);
        }
        catch (error) {
            console.error(`Failed to reconnect ${streamType} stream:`, error);
            this.handleStreamDisconnection(streamType); // Try again
        }
    }
    /**
     * REST API fallback for when WebSocket connections fail
     */
    async fetchRecentNews(symbols, since) {
        try {
            const sinceParam = since.toISOString();
            const symbolsParam = symbols.join(',');
            const url = `https://api.benzinga.com/api/v2/news?token=${this.benzingaConfig.apiKey}&tickers=${symbolsParam}&since=${sinceParam}`;
            const response = await this.httpClient.get(url);
            const newsItems = response.data || [];
            return newsItems.map((item) => ({
                symbol: item.tickers[0] || symbols[0],
                timestamp: new Date(item.created),
                type: 'news',
                data: {
                    title: item.title,
                    content: item.content,
                    author: item.author,
                    channels: item.channels,
                    tags: item.tags,
                    url: item.url
                },
                source: 'benzinga-rest',
                confidence: 0.8 // Slightly lower confidence for REST data
            }));
        }
        catch (error) {
            console.error('Failed to fetch news via REST API:', error);
            return [];
        }
    }
    /**
     * Fetch earnings calendar for pre-computation
     */
    async fetchEarningsCalendar(symbols, dateFrom) {
        try {
            const dateParam = dateFrom.toISOString().split('T')[0];
            const symbolsParam = symbols.join(',');
            const url = `${this.benzingaConfig.calendarApiUrl}/earnings?token=${this.benzingaConfig.apiKey}&symbols=${symbolsParam}&date_from=${dateParam}`;
            const response = await this.httpClient.get(url);
            const earningsEvents = response.data || [];
            return earningsEvents.map((event) => ({
                symbol: event.symbol,
                timestamp: new Date(event.date),
                type: 'earnings',
                data: {
                    period: event.period,
                    eps_estimate: event.eps_estimate,
                    revenue_estimate: event.revenue_estimate,
                    time: event.time,
                    importance: event.importance
                },
                source: 'benzinga-calendar',
                confidence: 0.9
            }));
        }
        catch (error) {
            console.error('Failed to fetch earnings calendar:', error);
            return [];
        }
    }
    /**
     * Perform disconnection from all streams
     */
    async performDisconnection() {
        // Close all WebSocket connections
        this.streamConnections.forEach((ws, streamType) => {
            if (ws.readyState === ws_1.default.OPEN) {
                ws.close();
            }
        });
        this.streamConnections.clear();
        this.streamReconnectAttempts.clear();
        // Clear individual stream references
        this.newsStream = undefined;
        this.earningsStream = undefined;
        this.analystStream = undefined;
    }
    /**
     * Subscribe to data for specified symbols (update focus stocks)
     */
    async performSubscription(symbols) {
        // Update focus stocks configuration
        this.benzingaConfig.focusStocks = [...new Set([...this.benzingaConfig.focusStocks, ...symbols])];
        // If connected, reconnect streams with updated symbol list
        if (this.getConnectionState() === 'connected') {
            console.log('Updating focus stocks and reconnecting streams...');
            await this.performDisconnection();
            await this.establishConnection();
        }
    }
    /**
     * Perform health check by testing stream connections
     */
    async performHealthCheck() {
        let healthyStreams = 0;
        let totalStreams = 0;
        this.streamConnections.forEach((ws, streamType) => {
            totalStreams++;
            if (ws.readyState === ws_1.default.OPEN) {
                healthyStreams++;
            }
        });
        // Consider healthy if at least 50% of streams are connected
        return totalStreams > 0 && (healthyStreams / totalStreams) >= 0.5;
    }
    // Utility methods for data analysis
    /**
     * Detect guidance updates in news content
     */
    detectGuidanceUpdate(content, tags) {
        const guidanceKeywords = ['guidance', 'outlook', 'forecast', 'expects', 'projects', 'estimates'];
        const contentLower = content.toLowerCase();
        return guidanceKeywords.some(keyword => contentLower.includes(keyword)) ||
            tags.some(tag => tag.toLowerCase().includes('guidance'));
    }
    /**
     * Analyze sentiment of news content
     */
    analyzeSentiment(title, content) {
        const text = (title + ' ' + content).toLowerCase();
        const positiveWords = ['beat', 'exceed', 'strong', 'growth', 'increase', 'up', 'gain', 'positive', 'bullish'];
        const negativeWords = ['miss', 'below', 'weak', 'decline', 'decrease', 'down', 'loss', 'negative', 'bearish'];
        const positiveCount = positiveWords.filter(word => text.includes(word)).length;
        const negativeCount = negativeWords.filter(word => text.includes(word)).length;
        if (positiveCount > negativeCount)
            return 'positive';
        if (negativeCount > positiveCount)
            return 'negative';
        return 'neutral';
    }
    /**
     * Extract numerical metrics from news content
     */
    extractMetrics(content) {
        const metrics = {};
        // Extract EPS figures
        const epsMatch = content.match(/\$?(\d+\.?\d*)\s*(?:per share|eps)/i);
        if (epsMatch && epsMatch[1]) {
            metrics.eps = parseFloat(epsMatch[1]);
        }
        // Extract revenue figures (in billions/millions)
        const revenueMatch = content.match(/\$?(\d+\.?\d*)\s*(?:billion|million)/i);
        if (revenueMatch && revenueMatch[1]) {
            const value = parseFloat(revenueMatch[1]);
            metrics.revenue = content.toLowerCase().includes('billion') ? value * 1000 : value;
        }
        return metrics;
    }
    /**
     * Calculate beat percentage for earnings metrics
     */
    calculateBeatPercentage(actual, estimate) {
        if (estimate === 0)
            return 0;
        return ((actual - estimate) / estimate) * 100;
    }
    /**
     * Parse guidance ranges from earnings data
     */
    parseGuidanceRanges(guidance) {
        const ranges = {};
        if (guidance.eps_guidance) {
            const epsMatch = guidance.eps_guidance.match(/(\d+\.?\d*)-(\d+\.?\d*)/);
            if (epsMatch && epsMatch[1] && epsMatch[2]) {
                ranges.eps = {
                    low: parseFloat(epsMatch[1]),
                    high: parseFloat(epsMatch[2]),
                    midpoint: (parseFloat(epsMatch[1]) + parseFloat(epsMatch[2])) / 2
                };
            }
        }
        if (guidance.revenue_guidance) {
            const revenueMatch = guidance.revenue_guidance.match(/(\d+\.?\d*)-(\d+\.?\d*)/);
            if (revenueMatch && revenueMatch[1] && revenueMatch[2]) {
                ranges.revenue = {
                    low: parseFloat(revenueMatch[1]),
                    high: parseFloat(revenueMatch[2]),
                    midpoint: (parseFloat(revenueMatch[1]) + parseFloat(revenueMatch[2])) / 2
                };
            }
        }
        return ranges;
    }
    /**
     * Assess overall earnings beat/miss
     */
    assessOverallBeat(message) {
        const epsBeat = message.eps.actual > message.eps.estimate;
        const revenueBeat = message.revenue.actual > message.revenue.estimate;
        if (epsBeat && revenueBeat)
            return 'beat';
        if (!epsBeat && !revenueBeat)
            return 'miss';
        return 'inline';
    }
    /**
     * Calculate earnings impact score
     */
    calculateEarningsImpact(message) {
        const epsImpact = Math.abs(this.calculateBeatPercentage(message.eps.actual, message.eps.estimate));
        const revenueImpact = Math.abs(this.calculateBeatPercentage(message.revenue.actual, message.revenue.estimate));
        // Weight EPS more heavily than revenue
        return (epsImpact * 0.7 + revenueImpact * 0.3) / 100;
    }
    /**
     * Get rating direction from analyst change
     */
    getRatingDirection(prior, current) {
        const ratings = ['sell', 'hold', 'buy'];
        const priorIndex = ratings.indexOf(prior.toLowerCase());
        const currentIndex = ratings.indexOf(current.toLowerCase());
        if (currentIndex > priorIndex)
            return 'upgrade';
        if (currentIndex < priorIndex)
            return 'downgrade';
        return 'maintain';
    }
    /**
     * Assess analyst impact
     */
    assessAnalystImpact(message) {
        const priceTargetChange = message.price_target_current - message.price_target_prior;
        const ratingDirection = this.getRatingDirection(message.rating_prior, message.rating_current);
        if (ratingDirection === 'upgrade' || priceTargetChange > 0)
            return 'positive';
        if (ratingDirection === 'downgrade' || priceTargetChange < 0)
            return 'negative';
        return 'neutral';
    }
    /**
     * Calculate confidence score for news messages
     */
    calculateNewsConfidence(message) {
        let confidence = 0.7; // Base confidence
        // Higher confidence for official channels
        if (message.channels.includes('earnings') || message.channels.includes('guidance')) {
            confidence += 0.2;
        }
        // Higher confidence for Benzinga newsdesk
        if (message.author.toLowerCase().includes('benzinga')) {
            confidence += 0.1;
        }
        return Math.min(confidence, 1.0);
    }
    /**
     * Calculate confidence score for analyst messages
     */
    calculateAnalystConfidence(message) {
        let confidence = 0.8; // Base confidence for analyst data
        // Higher confidence for major firms
        const majorFirms = ['goldman sachs', 'morgan stanley', 'jp morgan', 'bank of america'];
        if (majorFirms.some(firm => message.analyst_firm.toLowerCase().includes(firm))) {
            confidence += 0.1;
        }
        // Higher confidence for significant price target changes
        const priceTargetChange = Math.abs(message.price_target_current - message.price_target_prior);
        const changePercentage = priceTargetChange / message.price_target_prior;
        if (changePercentage > 0.1) { // >10% change
            confidence += 0.05;
        }
        return Math.min(confidence, 1.0);
    }
}
exports.BenzingaDataSource = BenzingaDataSource;
//# sourceMappingURL=BenzingaDataSource.js.map