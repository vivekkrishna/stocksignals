/**
 * Integration tests for all interfaces and validation functions
 */

import { ulid } from 'ulid';
import { 
  validateStock, 
  validateStockSymbol, 
  sanitizeStockSymbol 
} from '../validation/stockValidation';

import { 
  validateRecommendation, 
  validateRecommendationType, 
  validateConfidenceScore, 
  validateRecommendationTiming 
} from '../validation/recommendationValidation';

import { 
  validateStreamEvent, 
  validateStreamEventType, 
  validateEventPriority, 
  validateEventStatus, 
  createBasicStreamEvent 
} from '../validation/streamEventValidation';

import { 
  validateChatContext, 
  validateChatMessage, 
  validateChatMessageType, 
  createBasicChatMessage 
} from '../validation/chatContextValidation';

import { 
  validateDataPoint, 
  validateHealthStatus, 
  validateDataType, 
  validateConfidence, 
  createBasicDataPoint 
} from '../validation/dataSourceValidation';

import { 
  Stock, 
  Recommendation, 
  StreamEvent, 
  EventPriority, 
  EventStatus, 
  ChatContext, 
  ChatMessage, 
  DataPoint 
} from './index';

describe('Stock Validation', () => {
  const validStock: Stock = {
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
    const result = validateStock(validStock);
    expect(result.isValid).toBe(true);
    expect(result.value).toBeDefined();
    expect(result.error).toBeUndefined();
  });

  test('should reject invalid stock symbol', () => {
    const invalidStock = { ...validStock, symbol: 'invalid123' };
    const result = validateStock(invalidStock);
    expect(result.isValid).toBe(false);
    expect(result.error).toContain('symbol');
  });

  test('should reject negative market cap', () => {
    const invalidStock = { ...validStock, marketCap: -1000 };
    const result = validateStock(invalidStock);
    expect(result.isValid).toBe(false);
    expect(result.error).toContain('marketCap');
  });

  test('should validate stock symbol format', () => {
    expect(validateStockSymbol('AAPL')).toBe(true);
    expect(validateStockSymbol('GOOGL')).toBe(true);
    expect(validateStockSymbol('invalid')).toBe(false);
    expect(validateStockSymbol('123')).toBe(false);
  });

  test('should sanitize stock symbol', () => {
    expect(sanitizeStockSymbol(' aapl ')).toBe('AAPL');
    expect(sanitizeStockSymbol('googl')).toBe('GOOGL');
  });
});

describe('Recommendation Validation', () => {
  const validRecommendation: Recommendation = {
    id: ulid(),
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
    const result = validateRecommendation(validRecommendation);
    expect(result.isValid).toBe(true);
    expect(result.value).toBeDefined();
  });

  test('should reject invalid recommendation type', () => {
    const invalid = { ...validRecommendation, recommendation: 'INVALID' };
    const result = validateRecommendation(invalid);
    expect(result.isValid).toBe(false);
  });

  test('should validate recommendation types', () => {
    expect(validateRecommendationType('BUY')).toBe(true);
    expect(validateRecommendationType('SELL')).toBe(true);
    expect(validateRecommendationType('HOLD')).toBe(true);
    expect(validateRecommendationType('INVALID')).toBe(false);
  });

  test('should validate confidence scores', () => {
    expect(validateConfidenceScore(0.5)).toBe(true);
    expect(validateConfidenceScore(0)).toBe(true);
    expect(validateConfidenceScore(1)).toBe(true);
    expect(validateConfidenceScore(-0.1)).toBe(false);
    expect(validateConfidenceScore(1.1)).toBe(false);
  });

  test('should validate recommendation timing', () => {
    const now = new Date();
    const future = new Date(now.getTime() + 3600000);
    const past = new Date(now.getTime() - 3600000);
    
    expect(validateRecommendationTiming(now, future)).toBe(true);
    expect(validateRecommendationTiming(now, past)).toBe(false);
  });
});

describe('StreamEvent Validation', () => {
  const validStreamEvent: StreamEvent = {
    id: ulid(),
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
    priority: EventPriority.MEDIUM,
    status: EventStatus.COMPLETED,
    tags: ['market-data', 'real-time']
  };

  test('should validate a valid stream event', () => {
    const result = validateStreamEvent(validStreamEvent);
    expect(result.isValid).toBe(true);
    expect(result.value).toBeDefined();
  });

  test('should validate stream event types', () => {
    expect(validateStreamEventType('data_ingestion')).toBe(true);
    expect(validateStreamEventType('analysis')).toBe(true);
    expect(validateStreamEventType('invalid')).toBe(false);
  });

  test('should validate event priorities', () => {
    expect(validateEventPriority(EventPriority.LOW)).toBe(true);
    expect(validateEventPriority(EventPriority.HIGH)).toBe(true);
    expect(validateEventPriority(999)).toBe(false);
  });

  test('should validate event statuses', () => {
    expect(validateEventStatus('pending')).toBe(true);
    expect(validateEventStatus('completed')).toBe(true);
    expect(validateEventStatus('invalid')).toBe(false);
  });

  test('should create basic stream event', () => {
    const event = createBasicStreamEvent(
      'analysis',
      'Technical analysis completed',
      { confidence: 0.8 }
    );
    
    expect(event.type).toBe('analysis');
    expect(event.description).toBe('Technical analysis completed');
    expect(event.priority).toBe(EventPriority.MEDIUM);
    expect(event.status).toBe(EventStatus.PENDING);
  });
});

describe('ChatContext Validation', () => {
  const validChatMessage: ChatMessage = {
    id: ulid(),
    type: 'user',
    content: 'What is the current recommendation for AAPL?',
    timestamp: new Date()
  };

  const validChatContext: ChatContext = {
    sessionId: ulid(),
    symbol: 'AAPL',
    relatedEvents: [ulid()],
    conversationHistory: [validChatMessage],
    createdAt: new Date(),
    lastActivity: new Date(),
    isActive: true
  };

  test('should validate a valid chat context', () => {
    const result = validateChatContext(validChatContext);
    expect(result.isValid).toBe(true);
    expect(result.value).toBeDefined();
  });

  test('should validate a valid chat message', () => {
    const result = validateChatMessage(validChatMessage);
    expect(result.isValid).toBe(true);
    expect(result.value).toBeDefined();
  });

  test('should validate chat message types', () => {
    expect(validateChatMessageType('user')).toBe(true);
    expect(validateChatMessageType('assistant')).toBe(true);
    expect(validateChatMessageType('system')).toBe(true);
    expect(validateChatMessageType('invalid')).toBe(false);
  });

  test('should create basic chat message', () => {
    const message = createBasicChatMessage('user', 'Hello');
    expect(message.type).toBe('user');
    expect(message.content).toBe('Hello');
    expect(message.timestamp).toBeDefined();
    expect(message.id).toBeDefined();
  });
});

describe('DataPoint Validation', () => {
  const validDataPoint: DataPoint = {
    symbol: 'AAPL',
    timestamp: new Date(),
    type: 'price',
    data: { price: 150.00, volume: 1000000 },
    source: 'Benzinga',
    confidence: 0.95
  };

  test('should validate a valid data point', () => {
    const result = validateDataPoint(validDataPoint);
    expect(result.isValid).toBe(true);
    expect(result.value).toBeDefined();
  });

  test('should validate health statuses', () => {
    expect(validateHealthStatus('healthy')).toBe(true);
    expect(validateHealthStatus('degraded')).toBe(true);
    expect(validateHealthStatus('invalid')).toBe(false);
  });

  test('should validate data types', () => {
    expect(validateDataType('price')).toBe(true);
    expect(validateDataType('news')).toBe(true);
    expect(validateDataType('invalid')).toBe(false);
  });

  test('should validate confidence values', () => {
    expect(validateConfidence(0.5)).toBe(true);
    expect(validateConfidence(0)).toBe(true);
    expect(validateConfidence(1)).toBe(true);
    expect(validateConfidence(-0.1)).toBe(false);
    expect(validateConfidence(1.1)).toBe(false);
  });

  test('should create basic data point', () => {
    const dataPoint = createBasicDataPoint('aapl', 'price', { value: 150 }, 'test-source');
    expect(dataPoint.symbol).toBe('AAPL');
    expect(dataPoint.type).toBe('price');
    expect(dataPoint.source).toBe('test-source');
    expect(dataPoint.confidence).toBe(1.0);
  });
});

describe('Integration Tests', () => {
  test('should work with all interfaces together', () => {
    // Create a stock
    const stock: Stock = {
      symbol: 'AAPL',
      companyName: 'Apple Inc.',
      sector: 'Technology',
      marketCap: 3000000000000,
      avgVolume: 50000000,
      volatility: 0.25,
      lastUpdated: new Date()
    };

    // Validate the stock
    const stockValidation = validateStock(stock);
    expect(stockValidation.isValid).toBe(true);

    // Create a data point for the stock
    const dataPoint = createBasicDataPoint(stock.symbol, 'price', { price: 150 }, 'test-source');
    const dataPointValidation = validateDataPoint(dataPoint);
    expect(dataPointValidation.isValid).toBe(true);

    // Create a stream event
    const streamEvent = createBasicStreamEvent(
      'data_ingestion',
      `New price data for ${stock.symbol}`,
      dataPoint
    );
    const streamEventValidation = validateStreamEvent(streamEvent);
    expect(streamEventValidation.isValid).toBe(true);

    // Create a chat message
    const chatMessage = createBasicChatMessage('user', `Tell me about ${stock.symbol}`);
    const chatMessageValidation = validateChatMessage(chatMessage);
    expect(chatMessageValidation.isValid).toBe(true);
  });
});