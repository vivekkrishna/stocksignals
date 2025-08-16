# Integration Tests

This directory contains integration tests that test the complete functionality of components with real or near-real dependencies.

## Directory Structure

```
src/integration-tests/
├── services/                          # Service integration tests
│   ├── BenzingaDataSource.integration.test.ts  # Mock-based integration tests
│   └── BenzingaDataSource.real.test.ts         # Real API integration tests
├── jest.config.js                     # Jest configuration for integration tests
├── setup.ts                          # Test setup and utilities
└── README.md                         # This file
```

## Types of Integration Tests

### 1. Mock-based Integration Tests
**File**: `services/BenzingaDataSource.integration.test.ts`
- Tests complete component logic without external dependencies
- Uses mocked WebSocket connections
- Fast execution, no API costs
- Validates data processing pipeline

**Run with**:
```bash
npm run test:integration:mock
```

### 2. Real API Integration Tests
**File**: `services/BenzingaDataSource.real.test.ts`
- Tests with actual Benzinga API connections
- Requires valid API key and subscription
- Tests real WebSocket connections and data
- Market hours dependent

**Run with**:
```bash
# Set API key first
export BENZINGA_API_KEY="your-api-key-here"

# Run real API tests
npm run test:integration:real
```

## Running Integration Tests

### All Integration Tests
```bash
npm run test:integration
```

### Mock Integration Tests Only
```bash
npm run test:integration:mock
```

### Real API Tests Only (requires API key)
```bash
export BENZINGA_API_KEY="your-key"
npm run test:integration:real
```

### Specific Test File
```bash
npm test -- --testPathPattern=BenzingaDataSource.integration.test.ts
```

## Test Configuration

- **Timeout**: 30-60 seconds (longer for real API tests)
- **Environment**: Node.js
- **Coverage**: Collected from `../services/` directory
- **Setup**: Custom matchers and utilities in `setup.ts`

## Custom Matchers

Integration tests include custom Jest matchers:

```typescript
expect('AAPL').toBeValidStockSymbol();
expect(new Date()).toBeValidTimestamp();
```

## Real API Testing Requirements

### Benzinga API
- **Subscription**: Benzinga Pro ($25-50/month)
- **API Key**: Required in `BENZINGA_API_KEY` environment variable
- **Best Testing Times**: Market hours (9:30 AM - 4:00 PM EST)
- **Data Availability**: Higher during earnings season and news events

### Expected Real Test Results
- ✅ WebSocket connections to 3 Benzinga streams
- ✅ Real-time data reception (market dependent)
- ✅ Proper data structure validation
- ✅ Focus stock filtering verification
- ✅ Connection health monitoring

## Troubleshooting

### Mock Tests Failing
- Check that mocks are properly configured
- Verify test data matches expected formats
- Ensure proper cleanup in `afterEach`

### Real API Tests Failing
- Verify `BENZINGA_API_KEY` is set correctly
- Check API subscription is active
- Test during market hours for better data flow
- Verify network connectivity

### Timeout Issues
- Increase timeout in test files for slow connections
- Check if external APIs are responding
- Consider network latency in CI/CD environments

## Adding New Integration Tests

1. **Create test file** in appropriate subdirectory
2. **Use descriptive naming**: `ComponentName.integration.test.ts`
3. **Include both mock and real variants** if applicable
4. **Add proper cleanup** in `afterEach` hooks
5. **Document API requirements** in test comments
6. **Use custom matchers** for common validations

## CI/CD Considerations

- **Mock tests**: Can run in any environment
- **Real API tests**: Require API keys and may be skipped in CI
- **Timeouts**: May need adjustment for different environments
- **Rate limits**: Consider API rate limits in test design