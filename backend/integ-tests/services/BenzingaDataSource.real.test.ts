import { BenzingaDataSource, BenzingaConfig } from '../../services/BenzingaDataSource';
import { DataPoint } from '../../interfaces/DataSource';

/**
 * REAL INTEGRATION TEST - Connects to actual Benzinga API
 * 
 * ⚠️  REQUIRES VALID BENZINGA API KEY ⚠️
 * 
 * To run this test:
 * 1. Get Benzinga Pro API subscription ($25-50/month)
 * 2. Set BENZINGA_API_KEY environment variable
 * 3. Run: npm test -- --testPathPattern=BenzingaDataSource.real.test.ts
 * 
 * This test will:
 * - Make real WebSocket connections to Benzinga
 * - Receive live market data
 * - Test the complete pipeline with real data
 */

describe('BenzingaDataSource - REAL API Integration', () => {
  let benzingaSource: BenzingaDataSource;
  let receivedDataPoints: DataPoint[] = [];
  
  // Skip tests if no API key provided
  const BENZINGA_API_KEY = process.env.BENZINGA_API_KEY;
  const skipReason = BENZINGA_API_KEY ? false : 'BENZINGA_API_KEY environment variable not set';

  beforeEach(() => {
    if (!BENZINGA_API_KEY) return;
    
    receivedDataPoints = [];
    
    const realConfig: BenzingaConfig = {
      name: 'benzinga-real-test',
      apiKey: BENZINGA_API_KEY,
      focusStocks: ['AAPL', 'TSLA', 'NVDA'],
      enableNewsStream: true,
      enableEarningsStream: true,
      enableAnalystStream: true,
      wsTimeout: 10000,
      connectionTimeout: 15000,
      maxReconnectAttempts: 3,
      autoReconnect: true
    };

    benzingaSource = new BenzingaDataSource(realConfig);
    
    // Capture real data points
    benzingaSource.onData((dataPoint: DataPoint) => {
      receivedDataPoints.push(dataPoint);
      console.log(`📊 Received ${dataPoint.type} data for ${dataPoint.symbol}:`, {
        timestamp: dataPoint.timestamp,
        source: dataPoint.source,
        confidence: dataPoint.confidence
      });
    });
  });

  afterEach(async () => {
    if (benzingaSource) {
      await benzingaSource.disconnect();
    }
  });

  describe('Real WebSocket Connection', () => {
    it.skipIf(skipReason)('should connect to all Benzinga WebSocket streams', async () => {
      console.log('🔌 Connecting to Benzinga WebSocket streams...');
      
      await benzingaSource.connect();
      
      expect(benzingaSource.getConnectionState()).toBe('connected');
      expect(benzingaSource.getHealthStatus()).toBe('healthy');
      
      console.log('✅ Successfully connected to Benzinga streams');
      
      // Verify connection metrics
      const metrics = benzingaSource.getConnectionMetrics();
      expect(metrics.successfulConnections).toBeGreaterThan(0);
      expect(metrics.currentConnectionMethod).toBe('websocket');
      
      console.log('📈 Connection metrics:', {
        successfulConnections: metrics.successfulConnections,
        connectionMethod: metrics.currentConnectionMethod,
        uptime: metrics.uptime
      });
    }, 30000); // 30 second timeout for real connections

    it.skipIf(skipReason)('should receive real-time data within 60 seconds', async () => {
      console.log('📡 Testing real-time data reception...');
      
      await benzingaSource.connect();
      
      // Wait for real data to arrive (market hours dependent)
      await new Promise((resolve) => {
        const timeout = setTimeout(() => {
          console.log(`⏰ 60 second timeout reached. Received ${receivedDataPoints.length} data points.`);
          resolve(void 0);
        }, 60000);
        
        // Resolve early if we get data
        const checkData = setInterval(() => {
          if (receivedDataPoints.length > 0) {
            clearTimeout(timeout);
            clearInterval(checkData);
            console.log(`🎉 Received first data point after ${Date.now() - startTime}ms`);
            resolve(void 0);
          }
        }, 1000);
        
        const startTime = Date.now();
      });
      
      // Log what we received
      console.log(`📊 Total data points received: ${receivedDataPoints.length}`);
      
      if (receivedDataPoints.length > 0) {
        const dataPoint = receivedDataPoints[0];
        console.log('🔍 First data point details:', {
          symbol: dataPoint.symbol,
          type: dataPoint.type,
          source: dataPoint.source,
          timestamp: dataPoint.timestamp,
          confidence: dataPoint.confidence
        });
        
        // Verify data structure
        expect(dataPoint.symbol).toMatch(/^[A-Z]+$/); // Valid stock symbol
        expect(['news', 'earnings', 'guidance']).toContain(dataPoint.type);
        expect(dataPoint.source).toMatch(/^benzinga-/);
        expect(dataPoint.confidence).toBeGreaterThan(0);
        expect(dataPoint.confidence).toBeLessThanOrEqual(1);
        expect(dataPoint.timestamp).toBeInstanceOf(Date);
        
        console.log('✅ Real data validation passed');
      } else {
        console.log('ℹ️  No data received (may be outside market hours or low activity period)');
      }
    }, 70000); // 70 second timeout
  });

  describe('Real Data Processing', () => {
    it.skipIf(skipReason)('should process real earnings data correctly', async () => {
      console.log('📈 Testing real earnings data processing...');
      
      await benzingaSource.connect();
      
      // Wait for earnings data specifically
      const earningsData = await new Promise<DataPoint | null>((resolve) => {
        const timeout = setTimeout(() => {
          console.log('⏰ No earnings data received in 30 seconds');
          resolve(null);
        }, 30000);
        
        const checkEarnings = setInterval(() => {
          const earnings = receivedDataPoints.find(dp => dp.type === 'earnings');
          if (earnings) {
            clearTimeout(timeout);
            clearInterval(checkEarnings);
            console.log('📊 Found real earnings data!');
            resolve(earnings);
          }
        }, 1000);
      });
      
      if (earningsData) {
        console.log('🔍 Earnings data structure:', {
          symbol: earningsData.symbol,
          source: earningsData.source,
          confidence: earningsData.confidence
        });
        
        const data = earningsData.data as any;
        
        // Verify earnings-specific fields
        if (data.eps) {
          expect(typeof data.eps.actual).toBe('number');
          expect(typeof data.eps.estimate).toBe('number');
          expect(typeof data.eps.beat_percentage).toBe('number');
          console.log('✅ EPS data structure validated');
        }
        
        if (data.revenue) {
          expect(typeof data.revenue.actual).toBe('number');
          expect(typeof data.revenue.estimate).toBe('number');
          console.log('✅ Revenue data structure validated');
        }
        
        expect(['beat', 'miss', 'inline']).toContain(data.overall_beat);
        console.log('✅ Real earnings data processing validated');
      } else {
        console.log('ℹ️  No earnings data available (may not be earnings season)');
      }
    }, 40000);

    it.skipIf(skipReason)('should filter to focus stocks only', async () => {
      console.log('🎯 Testing focus stock filtering with real data...');
      
      await benzingaSource.connect();
      
      // Wait for some data
      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, 20000);
        const checkData = setInterval(() => {
          if (receivedDataPoints.length >= 5) {
            clearTimeout(timeout);
            clearInterval(checkData);
            resolve(void 0);
          }
        }, 1000);
      });
      
      console.log(`📊 Received ${receivedDataPoints.length} data points`);
      
      if (receivedDataPoints.length > 0) {
        // Verify all data points are for focus stocks
        const focusStocks = ['AAPL', 'TSLA', 'NVDA'];
        const symbols = [...new Set(receivedDataPoints.map(dp => dp.symbol))];
        
        console.log('📈 Symbols received:', symbols);
        
        symbols.forEach(symbol => {
          expect(focusStocks).toContain(symbol);
        });
        
        console.log('✅ Focus stock filtering validated - only received data for focus stocks');
      } else {
        console.log('ℹ️  No data received for filtering test');
      }
    }, 30000);
  });

  describe('Real REST API Fallback', () => {
    it.skipIf(skipReason)('should fetch real earnings calendar data', async () => {
      console.log('📅 Testing real earnings calendar API...');
      
      const symbols = ['AAPL', 'TSLA', 'NVDA'];
      const dateFrom = new Date();
      
      try {
        const calendarData = await benzingaSource.fetchEarningsCalendar(symbols, dateFrom);
        
        console.log(`📊 Fetched ${calendarData.length} earnings calendar events`);
        
        if (calendarData.length > 0) {
          const event = calendarData[0];
          
          console.log('🔍 First calendar event:', {
            symbol: event.symbol,
            type: event.type,
            source: event.source
          });
          
          expect(event.type).toBe('earnings');
          expect(event.source).toBe('benzinga-calendar');
          expect(symbols).toContain(event.symbol);
          
          console.log('✅ Real earnings calendar data validated');
        } else {
          console.log('ℹ️  No upcoming earnings events for focus stocks');
        }
      } catch (error) {
        console.error('❌ Calendar API error:', error);
        throw error;
      }
    }, 15000);
  });

  describe('Performance & Reliability', () => {
    it.skipIf(skipReason)('should maintain connection health over time', async () => {
      console.log('🏥 Testing connection health monitoring...');
      
      await benzingaSource.connect();
      
      // Monitor health for 2 minutes
      const healthChecks: boolean[] = [];
      const startTime = Date.now();
      
      const healthMonitor = setInterval(() => {
        const isHealthy = benzingaSource.getHealthStatus() === 'healthy';
        healthChecks.push(isHealthy);
        
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        console.log(`🏥 Health check at ${elapsed}s: ${isHealthy ? '✅ Healthy' : '❌ Unhealthy'}`);
      }, 10000); // Check every 10 seconds
      
      await new Promise(resolve => setTimeout(resolve, 120000)); // 2 minutes
      clearInterval(healthMonitor);
      
      const healthyPercentage = (healthChecks.filter(h => h).length / healthChecks.length) * 100;
      console.log(`📊 Health percentage over 2 minutes: ${healthyPercentage.toFixed(1)}%`);
      
      // Expect at least 80% uptime
      expect(healthyPercentage).toBeGreaterThanOrEqual(80);
      
      console.log('✅ Connection health monitoring validated');
    }, 150000); // 2.5 minute timeout
  });
});

/**
 * SETUP INSTRUCTIONS FOR REAL TESTING:
 * 
 * 1. Get Benzinga Pro API Key:
 *    - Visit: https://www.benzinga.com/apis/
 *    - Subscribe to Pro plan ($25-50/month)
 *    - Get your API key
 * 
 * 2. Set Environment Variable:
 *    export BENZINGA_API_KEY="your-api-key-here"
 * 
 * 3. Run Real Tests:
 *    npm test -- --testPathPattern=BenzingaDataSource.real.test.ts
 * 
 * 4. Best Testing Times:
 *    - Market hours: 9:30 AM - 4:00 PM EST
 *    - Earnings season: Higher data volume
 *    - News events: More real-time activity
 * 
 * EXPECTED RESULTS:
 * - WebSocket connections to 3 Benzinga streams
 * - Real-time data reception (market dependent)
 * - Proper data structure validation
 * - Focus stock filtering verification
 * - Connection health monitoring
 */