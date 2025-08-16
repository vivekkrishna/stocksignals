"use strict";
/**
 * Integration tests for all interfaces and validation functions
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ulid_1 = require("ulid");
const stockValidation_1 = require("../validation/stockValidation");
const recommendationValidation_1 = require("../validation/recommendationValidation");
const streamEventValidation_1 = require("../validation/streamEventValidation");
const chatContextValidation_1 = require("../validation/chatContextValidation");
const dataSourceValidation_1 = require("../validation/dataSourceValidation");
const index_1 = require("./index");
describe('Stock Validation', () => {
    const validStock = {
        symbol: 'AAPL',
        companyName: 'Apple Inc.',
        sector: 'Technology',
        marketCap: 3000000000000,
        avgVolume: 50000000,
        volatility: 0.25,
        lastUpdated: new Date(),
        currentPrice: 150.00,
        exchange: 'NASDAQ',
        currency: 'USD',
        isActive: true
    };
    test('should validate a valid stock', () => {
        const result = (0, stockValidation_1.validateStock)(validStock);
        expect(result.isValid).toBe(true);
        expect(result.value).toBeDefined();
        expect(result.error).toBeUndefined();
    });
    test('should reject invalid stock symbol', () => {
        const invalidStock = { ...validStock, symbol: 'invalid123' };
        const result = (0, stockValidation_1.validateStock)(invalidStock);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('symbol');
    });
    test('should reject negative market cap', () => {
        const invalidStock = { ...validStock, marketCap: -1000 };
        const result = (0, stockValidation_1.validateStock)(invalidStock);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('marketCap');
    });
    test('should validate stock symbol format', () => {
        expect((0, stockValidation_1.validateStockSymbol)('AAPL')).toBe(true);
        expect((0, stockValidation_1.validateStockSymbol)('GOOGL')).toBe(true);
        expect((0, stockValidation_1.validateStockSymbol)('invalid')).toBe(false);
        expect((0, stockValidation_1.validateStockSymbol)('123')).toBe(false);
    });
    test('should sanitize stock symbol', () => {
        expect((0, stockValidation_1.sanitizeStockSymbol)(' aapl ')).toBe('AAPL');
        expect((0, stockValidation_1.sanitizeStockSymbol)('googl')).toBe('GOOGL');
    });
});
describe('Recommendation Validation', () => {
    const validRecommendation = {
        id: (0, ulid_1.ulid)(),
        symbol: 'AAPL',
        recommendation: 'BUY',
        confidence: 0.85,
        reasoning: [{
                category: 'technical',
                description: 'Strong RSI signal',
                weight: 0.7,
                supportingData: { rsi: 30 }
            }],
        timestamp: new Date(),
        expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
        factors: {
            technical: {
                rsi: { value: 30, signal: 'oversold' },
                macd: { value: 1.2, signal: 0.8, histogram: 0.4, trend: 'bullish' },
                movingAverages: { sma20: 150, sma50: 145, position: 'above' },
                bollingerBands: { upper: 155, middle: 150, lower: 145, position: 'within_bands' }
            },
            sentiment: {
                overallSentiment: 0.6,
                newsSentiment: { score: 0.7, articleCount: 5, sources: ['Reuters', 'Bloomberg'] }
            },
            fundamental: {
                peRatio: { current: 25, sectorAverage: 22, comparison: 'overvalued' },
                earnings: {
                    lastQuarter: { actual: 1.5, expected: 1.4, surprise: 0.1 },
                    growth: 0.15
                },
                revenue: { current: 100000000, growth: 0.12 }
            }
        }
    };
    test('should validate a valid recommendation', () => {
        const result = (0, recommendationValidation_1.validateRecommendation)(validRecommendation);
        expect(result.isValid).toBe(true);
        expect(result.value).toBeDefined();
    });
    test('should reject invalid recommendation type', () => {
        const invalid = { ...validRecommendation, recommendation: 'INVALID' };
        const result = (0, recommendationValidation_1.validateRecommendation)(invalid);
        expect(result.isValid).toBe(false);
    });
    test('should validate recommendation types', () => {
        expect((0, recommendationValidation_1.validateRecommendationType)('BUY')).toBe(true);
        expect((0, recommendationValidation_1.validateRecommendationType)('SELL')).toBe(true);
        expect((0, recommendationValidation_1.validateRecommendationType)('HOLD')).toBe(true);
        expect((0, recommendationValidation_1.validateRecommendationType)('INVALID')).toBe(false);
    });
    test('should validate confidence scores', () => {
        expect((0, recommendationValidation_1.validateConfidenceScore)(0.5)).toBe(true);
        expect((0, recommendationValidation_1.validateConfidenceScore)(0)).toBe(true);
        expect((0, recommendationValidation_1.validateConfidenceScore)(1)).toBe(true);
        expect((0, recommendationValidation_1.validateConfidenceScore)(-0.1)).toBe(false);
        expect((0, recommendationValidation_1.validateConfidenceScore)(1.1)).toBe(false);
    });
    test('should validate recommendation timing', () => {
        const now = new Date();
        const future = new Date(now.getTime() + 3600000);
        const past = new Date(now.getTime() - 3600000);
        expect((0, recommendationValidation_1.validateRecommendationTiming)(now, future)).toBe(true);
        expect((0, recommendationValidation_1.validateRecommendationTiming)(now, past)).toBe(false);
    });
});
describe('StreamEvent Validation', () => {
    const validStreamEvent = {
        id: (0, ulid_1.ulid)(),
        timestamp: new Date(),
        type: 'data_ingestion',
        symbol: 'AAPL',
        description: 'New market data received',
        details: {
            source: 'Benzinga',
            dataType: 'price',
            recordCount: 100,
            processingTimeMs: 50
        },
        priority: index_1.EventPriority.MEDIUM,
        status: index_1.EventStatus.COMPLETED,
        tags: ['market-data', 'real-time']
    };
    test('should validate a valid stream event', () => {
        const result = (0, streamEventValidation_1.validateStreamEvent)(validStreamEvent);
        expect(result.isValid).toBe(true);
        expect(result.value).toBeDefined();
    });
    test('should validate stream event types', () => {
        expect((0, streamEventValidation_1.validateStreamEventType)('data_ingestion')).toBe(true);
        expect((0, streamEventValidation_1.validateStreamEventType)('analysis')).toBe(true);
        expect((0, streamEventValidation_1.validateStreamEventType)('invalid')).toBe(false);
    });
    test('should validate event priorities', () => {
        expect((0, streamEventValidation_1.validateEventPriority)(index_1.EventPriority.LOW)).toBe(true);
        expect((0, streamEventValidation_1.validateEventPriority)(index_1.EventPriority.HIGH)).toBe(true);
        expect((0, streamEventValidation_1.validateEventPriority)(999)).toBe(false);
    });
    test('should validate event statuses', () => {
        expect((0, streamEventValidation_1.validateEventStatus)('pending')).toBe(true);
        expect((0, streamEventValidation_1.validateEventStatus)('completed')).toBe(true);
        expect((0, streamEventValidation_1.validateEventStatus)('invalid')).toBe(false);
    });
    test('should create basic stream event', () => {
        const event = (0, streamEventValidation_1.createBasicStreamEvent)('analysis', 'Technical analysis completed', { confidence: 0.8 });
        expect(event.type).toBe('analysis');
        expect(event.description).toBe('Technical analysis completed');
        expect(event.priority).toBe(index_1.EventPriority.MEDIUM);
        expect(event.status).toBe(index_1.EventStatus.PENDING);
    });
});
describe('ChatContext Validation', () => {
    const validChatMessage = {
        id: (0, ulid_1.ulid)(),
        type: 'user',
        content: 'What is the current recommendation for AAPL?',
        timestamp: new Date()
    };
    const validChatContext = {
        sessionId: (0, ulid_1.ulid)(),
        symbol: 'AAPL',
        relatedEvents: [(0, ulid_1.ulid)()],
        conversationHistory: [validChatMessage],
        createdAt: new Date(),
        lastActivity: new Date(),
        isActive: true
    };
    test('should validate a valid chat context', () => {
        const result = (0, chatContextValidation_1.validateChatContext)(validChatContext);
        expect(result.isValid).toBe(true);
        expect(result.value).toBeDefined();
    });
    test('should validate a valid chat message', () => {
        const result = (0, chatContextValidation_1.validateChatMessage)(validChatMessage);
        expect(result.isValid).toBe(true);
        expect(result.value).toBeDefined();
    });
    test('should validate chat message types', () => {
        expect((0, chatContextValidation_1.validateChatMessageType)('user')).toBe(true);
        expect((0, chatContextValidation_1.validateChatMessageType)('assistant')).toBe(true);
        expect((0, chatContextValidation_1.validateChatMessageType)('system')).toBe(true);
        expect((0, chatContextValidation_1.validateChatMessageType)('invalid')).toBe(false);
    });
    test('should create basic chat message', () => {
        const message = (0, chatContextValidation_1.createBasicChatMessage)('user', 'Hello');
        expect(message.type).toBe('user');
        expect(message.content).toBe('Hello');
        expect(message.timestamp).toBeDefined();
        expect(message.id).toBeDefined();
    });
});
describe('DataPoint Validation', () => {
    const validDataPoint = {
        symbol: 'AAPL',
        timestamp: new Date(),
        type: 'price',
        data: { price: 150.00, volume: 1000000 },
        source: 'Benzinga',
        confidence: 0.95
    };
    test('should validate a valid data point', () => {
        const result = (0, dataSourceValidation_1.validateDataPoint)(validDataPoint);
        expect(result.isValid).toBe(true);
        expect(result.value).toBeDefined();
    });
    test('should validate health statuses', () => {
        expect((0, dataSourceValidation_1.validateHealthStatus)('healthy')).toBe(true);
        expect((0, dataSourceValidation_1.validateHealthStatus)('degraded')).toBe(true);
        expect((0, dataSourceValidation_1.validateHealthStatus)('invalid')).toBe(false);
    });
    test('should validate data types', () => {
        expect((0, dataSourceValidation_1.validateDataType)('price')).toBe(true);
        expect((0, dataSourceValidation_1.validateDataType)('news')).toBe(true);
        expect((0, dataSourceValidation_1.validateDataType)('invalid')).toBe(false);
    });
    test('should validate confidence values', () => {
        expect((0, dataSourceValidation_1.validateConfidence)(0.5)).toBe(true);
        expect((0, dataSourceValidation_1.validateConfidence)(0)).toBe(true);
        expect((0, dataSourceValidation_1.validateConfidence)(1)).toBe(true);
        expect((0, dataSourceValidation_1.validateConfidence)(-0.1)).toBe(false);
        expect((0, dataSourceValidation_1.validateConfidence)(1.1)).toBe(false);
    });
    test('should create basic data point', () => {
        const dataPoint = (0, dataSourceValidation_1.createBasicDataPoint)('aapl', 'price', { value: 150 }, 'test-source');
        expect(dataPoint.symbol).toBe('AAPL');
        expect(dataPoint.type).toBe('price');
        expect(dataPoint.source).toBe('test-source');
        expect(dataPoint.confidence).toBe(1.0);
    });
});
describe('Integration Tests', () => {
    test('should work with all interfaces together', () => {
        // Create a stock
        const stock = {
            symbol: 'AAPL',
            companyName: 'Apple Inc.',
            sector: 'Technology',
            marketCap: 3000000000000,
            avgVolume: 50000000,
            volatility: 0.25,
            lastUpdated: new Date()
        };
        // Validate the stock
        const stockValidation = (0, stockValidation_1.validateStock)(stock);
        expect(stockValidation.isValid).toBe(true);
        // Create a data point for the stock
        const dataPoint = (0, dataSourceValidation_1.createBasicDataPoint)(stock.symbol, 'price', { price: 150 }, 'test-source');
        const dataPointValidation = (0, dataSourceValidation_1.validateDataPoint)(dataPoint);
        expect(dataPointValidation.isValid).toBe(true);
        // Create a stream event
        const streamEvent = (0, streamEventValidation_1.createBasicStreamEvent)('data_ingestion', `New price data for ${stock.symbol}`, dataPoint);
        const streamEventValidation = (0, streamEventValidation_1.validateStreamEvent)(streamEvent);
        expect(streamEventValidation.isValid).toBe(true);
        // Create a chat message
        const chatMessage = (0, chatContextValidation_1.createBasicChatMessage)('user', `Tell me about ${stock.symbol}`);
        const chatMessageValidation = (0, chatContextValidation_1.validateChatMessage)(chatMessage);
        expect(chatMessageValidation.isValid).toBe(true);
    });
});
//# sourceMappingURL=index.test.js.map