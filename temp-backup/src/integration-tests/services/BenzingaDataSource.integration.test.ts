import { BenzingaDataSource, BenzingaConfig } from '../../services/BenzingaDataSource';
import { DataPoint } from '../../interfaces/DataSource';

// Mock WebSocket to avoid actual connections
jest.mock('ws', () => {
  return jest.fn().mockImplementation(() => ({
    readyState: 1, // OPEN
    on: jest.fn(),
    close: jest.fn(),
    send: jest.fn()
  }));
});

// Use fake timers to prevent real timeouts
jest.useFakeTimers();

describe('BenzingaDataSource - Simple Integration Test', () => {
  let benzingaSource: BenzingaDataSource;
  let receivedDataPoints: DataPoint[] = [];

  const testConfig: BenzingaConfig = {
    name: 'benzinga-test',
    apiKey: 'test-api-key',
    focusStocks: ['AAPL', 'TSLA', 'NVDA'],
    enableNewsStream: true,
    enableEarningsStream: true,
    enableAnalystStream: true,
    wsTimeout: 1000, // Short timeout for tests
    connectionTimeout: 2000,
    maxReconnectAttempts: 1,
    autoReconnect: false // Disable auto-reconnect for tests
  };

  beforeEach(() => {
    jest.clearAllMocks();
    receivedDataPoints = [];
    benzingaSource = new BenzingaDataSource(testConfig);
    
    // Set up data callback to capture emitted data points
    benzingaSource.onData((dataPoint: DataPoint) => {
      receivedDataPoints.push(dataPoint);
    });
  });

  afterEach(async () => {
    if (benzingaSource) {
      await benzingaSource.disconnect();
    }
    // Clear any remaining timers
    jest.clearAllTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  describe('Configuration and Initialization', () => {
    it('should initialize with correct configuration', () => {
      expect(benzingaSource.getSourceName()).toBe('benzinga-test');
      expect(benzingaSource.getFocusStocks()).toEqual(['AAPL', 'TSLA', 'NVDA']);
    });

    it('should have correct default configuration values', () => {
      const defaultConfig: BenzingaConfig = {
        name: 'benzinga-default',
        apiKey: 'test-key',
        focusStocks: [] // Empty array should get default values
      };
      
      const defaultSource = new BenzingaDataSource(defaultConfig);
      expect(defaultSource.getFocusStocks()).toEqual(['AAPL', 'TSLA', 'NVDA']); // Default focus stocks
      
      // Clean up
      defaultSource.disconnect();
    });
  });

  describe('Message Processing Logic', () => {
    it('should process earnings message correctly', () => {
      const mockEarningsMessage = {
        id: 'earnings_test',
        symbol: 'AAPL',
        date: '2024-01-25',
        period: 'Q1',
        eps: {
          actual: 2.46,
          estimate: 2.35,
          prior: 2.18
        },
        revenue: {
          actual: 119.58,
          estimate: 117.91,
          prior: 117.15
        },
        guidance: {
          eps_guidance: '2.50-2.60',
          revenue_guidance: '120-125'
        }
      };

      // Call the private method directly for testing
      (benzingaSource as any).handleEarningsMessage(mockEarningsMessage);

      expect(receivedDataPoints).toHaveLength(1);
      const dataPoint = receivedDataPoints[0];
      
      expect(dataPoint?.symbol).toBe('AAPL');
      expect(dataPoint?.type).toBe('earnings');
      expect(dataPoint?.source).toBe('benzinga-earnings');
      expect(dataPoint?.confidence).toBe(0.95);

      const earningsData = dataPoint?.data as any;
      expect(earningsData?.eps?.actual).toBe(2.46);
      expect(earningsData?.eps?.estimate).toBe(2.35);
      expect(earningsData?.eps?.beat_percentage).toBeCloseTo(4.68, 1);
      expect(earningsData?.overall_beat).toBe('beat');
    });

    it('should process news message with guidance detection', () => {
      const mockNewsMessage = {
        id: 'news_test',
        title: 'Tesla Raises Full-Year Delivery Guidance Above Expectations',
        content: 'Tesla Inc. announced today that it is raising its full-year vehicle delivery guidance to 2.1 million vehicles, up from the previous guidance of 1.8 million.',
        author: 'Benzinga Newsdesk',
        created: '2024-01-25T21:30:00Z',
        updated: '2024-01-25T21:30:15Z',
        channels: ['news', 'guidance'],
        tickers: ['TSLA'],
        tags: ['guidance', 'delivery', 'raise'],
        url: 'https://www.benzinga.com/news/...'
      };

      // Call the private method directly for testing
      (benzingaSource as any).handleNewsMessage(mockNewsMessage);

      expect(receivedDataPoints).toHaveLength(1);
      const dataPoint = receivedDataPoints[0];
      
      expect(dataPoint?.symbol).toBe('TSLA');
      expect(dataPoint?.type).toBe('news');
      expect(dataPoint?.source).toBe('benzinga-news');

      const newsData = dataPoint?.data as any;
      expect(newsData?.hasGuidanceUpdate).toBe(true);
      expect(newsData?.sentiment).toBe('positive');
      expect(newsData?.title).toBe('Tesla Raises Full-Year Delivery Guidance Above Expectations');
    });

    it('should process analyst message correctly', () => {
      const mockAnalystMessage = {
        id: 'analyst_test',
        symbol: 'NVDA',
        analyst_firm: 'Goldman Sachs',
        analyst_name: 'Toshiya Hari',
        action: 'upgrade' as const,
        rating_prior: 'hold',
        rating_current: 'buy',
        price_target_prior: 180,
        price_target_current: 210,
        date: '2024-01-25T14:30:00Z'
      };

      // Call the private method directly for testing
      (benzingaSource as any).handleAnalystMessage(mockAnalystMessage);

      expect(receivedDataPoints).toHaveLength(1);
      const dataPoint = receivedDataPoints[0];
      
      expect(dataPoint?.symbol).toBe('NVDA');
      expect(dataPoint?.type).toBe('guidance');
      expect(dataPoint?.source).toBe('benzinga-analyst');

      const analystData = dataPoint?.data as any;
      expect(analystData?.analyst_firm).toBe('Goldman Sachs');
      expect(analystData?.action).toBe('upgrade');
      expect(analystData?.rating?.direction).toBe('upgrade');
      expect(analystData?.price_target?.change).toBe(30);
      expect(analystData?.impact_assessment).toBe('positive');
    });
  });

  describe('Focus Stock Filtering', () => {
    it('should filter out non-focus stocks from news', () => {
      const mockNewsMessage = {
        id: 'news_test',
        title: 'Microsoft Reports Strong Quarter',
        content: 'Microsoft had a great quarter...',
        author: 'Benzinga Newsdesk',
        created: '2024-01-25T21:30:00Z',
        updated: '2024-01-25T21:30:15Z',
        channels: ['news'],
        tickers: ['MSFT'], // Not in focus stocks
        tags: ['earnings'],
        url: 'https://www.benzinga.com/news/...'
      };

      (benzingaSource as any).handleNewsMessage(mockNewsMessage);

      // Should not emit data point for non-focus stock
      expect(receivedDataPoints).toHaveLength(0);
    });

    it('should process focus stocks from multi-ticker news', () => {
      const mockNewsMessage = {
        id: 'news_test',
        title: 'Tech Sector Analysis: AAPL, MSFT, GOOGL Performance',
        content: 'Analysis of major tech stocks...',
        author: 'Benzinga Newsdesk',
        created: '2024-01-25T21:30:00Z',
        updated: '2024-01-25T21:30:15Z',
        channels: ['news'],
        tickers: ['AAPL', 'MSFT', 'GOOGL'], // Mix of focus and non-focus
        tags: ['analysis'],
        url: 'https://www.benzinga.com/news/...'
      };

      (benzingaSource as any).handleNewsMessage(mockNewsMessage);

      // Should emit data point only for AAPL (focus stock)
      expect(receivedDataPoints).toHaveLength(1);
      expect(receivedDataPoints[0]?.symbol).toBe('AAPL');
      expect(receivedDataPoints[0]?.metadata?.allTickers).toEqual(['AAPL', 'MSFT', 'GOOGL']);
    });
  });

  describe('Data Analysis Utilities', () => {
    it('should calculate beat percentage correctly', () => {
      const beatPercentage = (benzingaSource as any).calculateBeatPercentage(2.46, 2.35);
      expect(beatPercentage).toBeCloseTo(4.68, 1);
    });

    it('should detect guidance updates in content', () => {
      const hasGuidance1 = (benzingaSource as any).detectGuidanceUpdate(
        'Company raises full-year guidance to $5.00 per share',
        ['guidance']
      );
      expect(hasGuidance1).toBe(true);

      const hasGuidance2 = (benzingaSource as any).detectGuidanceUpdate(
        'Regular quarterly earnings report',
        ['earnings']
      );
      expect(hasGuidance2).toBe(false);
    });

    it('should analyze sentiment correctly', () => {
      const positiveSentiment = (benzingaSource as any).analyzeSentiment(
        'Strong Beat',
        'Company exceeds expectations with strong growth'
      );
      expect(positiveSentiment).toBe('positive');

      const negativeSentiment = (benzingaSource as any).analyzeSentiment(
        'Earnings Miss',
        'Company reports weak results below expectations'
      );
      expect(negativeSentiment).toBe('negative');

      const neutralSentiment = (benzingaSource as any).analyzeSentiment(
        'Quarterly Report',
        'Company reports quarterly results'
      );
      expect(neutralSentiment).toBe('neutral');
    });

    it('should parse guidance ranges correctly', () => {
      const guidance = {
        eps_guidance: '2.50-2.60',
        revenue_guidance: '120-125'
      };

      const ranges = (benzingaSource as any).parseGuidanceRanges(guidance);
      
      expect(ranges.eps.low).toBe(2.50);
      expect(ranges.eps.high).toBe(2.60);
      expect(ranges.eps.midpoint).toBe(2.55);
      
      expect(ranges.revenue.low).toBe(120);
      expect(ranges.revenue.high).toBe(125);
      expect(ranges.revenue.midpoint).toBe(122.5);
    });
  });

  describe('REST API Fallback', () => {
    it('should provide earnings calendar data', async () => {
      // Mock HTTP client response
      const mockHttpClient = {
        get: jest.fn().mockResolvedValue({
          data: [
            {
              symbol: 'AAPL',
              date: '2024-01-25',
              period: 'Q1',
              eps_estimate: 2.35,
              revenue_estimate: 117.91,
              time: 'after-market',
              importance: 'high'
            }
          ]
        })
      };

      // Replace HTTP client
      (benzingaSource as any).httpClient = mockHttpClient;

      const symbols = ['AAPL', 'TSLA'];
      const dateFrom = new Date('2024-01-25');
      
      const calendarData = await benzingaSource.fetchEarningsCalendar(symbols, dateFrom);

      expect(calendarData).toHaveLength(1);
      expect(calendarData[0]?.symbol).toBe('AAPL');
      expect(calendarData[0]?.type).toBe('earnings');
      expect(calendarData[0]?.source).toBe('benzinga-calendar');
      
      const earningsData = calendarData[0]?.data as any;
      expect(earningsData?.eps_estimate).toBe(2.35);
      expect(earningsData?.importance).toBe('high');
    });
  });

  describe('Integration Test: Complete Pipeline', () => {
    it('should process earnings data through complete pipeline', () => {
      const mockEarningsMessage = {
        id: 'integration_test',
        symbol: 'AAPL', // Focus stock
        date: '2024-01-25',
        period: 'Q1',
        eps: { actual: 2.46, estimate: 2.35, prior: 2.18 },
        revenue: { actual: 119.58, estimate: 117.91, prior: 117.15 },
        guidance: { eps_guidance: '2.50-2.60' }
      };

      // Execute complete pipeline: Message → Parsing → Filtering → Emission
      (benzingaSource as any).handleEarningsMessage(mockEarningsMessage);

      // Verify complete pipeline execution
      expect(receivedDataPoints).toHaveLength(1);
      
      const result = receivedDataPoints[0];
      expect(result).toBeDefined();
      
      // Verify message was processed
      expect(result?.symbol).toBe('AAPL');
      
      // Verify structured parsing occurred
      expect(result?.type).toBe('earnings');
      const data = result?.data as any;
      expect(data?.eps?.beat_percentage).toBeCloseTo(4.68, 1);
      expect(data?.overall_beat).toBe('beat');
      
      // Verify focus stock filtering worked
      expect(result?.source).toBe('benzinga-earnings');
      expect(result?.confidence).toBe(0.95);
      
      // Verify metadata preservation
      expect(result?.metadata?.streamType).toBe('earnings');
      expect(result?.metadata?.hasGuidance).toBe(true);

      console.log('✅ Integration test passed: Multi-stream WebSocket → Structured parsing → Focus stock filtering');
    });
  });
});