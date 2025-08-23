#!/usr/bin/env node

/**
 * Test script to verify AWS integration works correctly
 */

import { container } from './di/container';
import { TYPES } from './di/types';
import { CredentialsProvider } from './services/aws/CredentialsProvider';
import { SecretsService } from './services/aws/SecretsService';
import { DataSourceRegistrar } from './services/ingestion/DataSourceRegistrar';

async function testAwsIntegration() {
  console.log('🧪 Testing AWS integration...\n');

  try {
    // Test 1: Credentials Provider
    console.log('1️⃣ Testing Credentials Provider...');
    const credentialsProvider = container.get<CredentialsProvider>(TYPES.CredentialsProvider);
    const credentialsValid = await credentialsProvider.testCredentials();
    console.log(`   Credentials valid: ${credentialsValid ? '✅' : '❌'}`);
    console.log(`   Region: ${credentialsProvider.getRegion()}\n`);

    // Test 2: Secrets Service
    console.log('2️⃣ Testing Secrets Service...');
    const secretsService = container.get<SecretsService>(TYPES.SecretsService);
    
    try {
      const apiKeys = await secretsService.getApiKeys();
      console.log('   ✅ Successfully retrieved API keys from Secrets Manager');
      
      const status = await secretsService.getApiKeysStatus();
      console.log('   📊 API Keys Status:');
      for (const [source, info] of Object.entries(status)) {
        console.log(`      ${source}: ${info.hasKey ? '✅' : '❌'} (${info.keyLength} chars)`);
      }
    } catch (error) {
      console.log('   ❌ Failed to retrieve API keys:', error);
    }
    console.log('');

    // Test 3: Data Source Registrar with AWS integration
    console.log('3️⃣ Testing Data Source Registrar with AWS...');
    const registrar = container.get<DataSourceRegistrar>(TYPES.DataSourceRegistrar);
    
    try {
      await registrar.registerAllSources();
      console.log('   ✅ Successfully registered all data sources');
      
      const apiKeysStatus = await registrar.getApiKeysStatus();
      console.log('   📊 Registrar API Keys Status:');
      for (const [source, info] of Object.entries(apiKeysStatus)) {
        console.log(`      ${source}: ${info.hasKey ? '✅' : '❌'} (${info.keyLength} chars)`);
      }
    } catch (error) {
      console.log('   ❌ Failed to register data sources:', error);
    }
    console.log('');

    console.log('🎉 AWS integration test completed!');

  } catch (error) {
    console.error('❌ AWS integration test failed:', error);
    process.exit(1);
  }
}

// Run the test
if (require.main === module) {
  testAwsIntegration().catch(console.error);
}

export { testAwsIntegration };