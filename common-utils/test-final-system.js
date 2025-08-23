#!/usr/bin/env node

// Final test of the complete DI system
const { getConfiguredStocks, getStockInfo, getMultiSourceConfig } = require('./dist/di/container');

console.log('🧪 Final system test...\n');

async function testFinalSystem() {
  try {
    console.log('1️⃣ Testing Node.js environment (YAML loading)...');
    const stocks = await getConfiguredStocks();
    console.log('📊 Configured stocks:', stocks);
    console.log('📈 Total stocks:', stocks.length);
    
    console.log('\n2️⃣ Testing stock info with metadata...');
    const stockInfo = await getStockInfo();
    console.log('📋 Stock details:');
    stockInfo.forEach(stock => {
      console.log(`  ${stock.symbol}: ${stock.name} (${stock.sector}) - Sources: ${stock.sources.join(', ')}`);
    });
    
    console.log('\n3️⃣ Testing multi-source config structure...');
    const config = await getMultiSourceConfig();
    console.log('⚙️ Config loaded with', Object.keys(config.streams).length, 'stocks');
    
    // Test specific stock
    const aaplConfig = config.streams.AAPL;
    if (aaplConfig) {
      console.log(`📱 AAPL config: ${aaplConfig.name} (${aaplConfig.sector}) - ${aaplConfig.sources.length} sources`);
    }
    
    console.log('\n✅ Final system test completed successfully!');
    console.log('🎯 Single source of truth from YAML file working perfectly!');
  } catch (error) {
    console.error('❌ Final system test failed:', error);
  }
}

testFinalSystem();