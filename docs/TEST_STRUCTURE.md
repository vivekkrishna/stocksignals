# Test Structure Documentation

## Overview

Tests are now organized into separate directories for better separation of concerns:

```
src/
├── services/
│   └── __tests__/                    # Unit Tests
│       ├── AbstractDataSource.test.ts
│       ├── BenzingaDataSource.test.ts  # Original complex integration test
│       └── HttpClient.test.ts
└── integration-tests/                 # Integration Tests
    ├── services/
    │   ├── BenzingaDataSource.integration.test.ts  # Mock-based integration
    │   └── BenzingaDataSource.real.test.ts         # Real API integration
    ├── jest.config.js                 # Integration test configuration
    ├── setup.ts                       # Integration test setup
    └── README.md                       # Integration test documentation
```

## Test Types

### 1. Unit Tests (`src/services/__tests__/`)
- **Purpose**: Test individual components in isolation
- **Dependencies**: Mocked/stubbed
- **Speed**: Fast (< 1 second per test)
- **Coverage**: Individual methods and functions
- **Run with**: `npm run test:unit`

### 2. Mock-based Integration Tests (`src/integration-tests/services/`)
- **Purpose**: Test complete component workflows without external dependencies
- **Dependencies**: Mocked WebSocket, HTTP clients
- **Speed**: Fast (1-5 seconds per test)
- **Coverage**: End-to-end component logic
- **Run with**: `npm run test:integration:mock`

### 3. Real API Integration Tests (`src/integration-tests/services/`)
- **Purpose**: Test with actual external API connections
- **Dependencies**: Real Benzinga API (requires API key)
- **Speed**: Slow (10-60 seconds per test)
- **Coverage**: Real-world integration scenarios
- **Run with**: `npm run test:integration:real`

## NPM Scripts

| Script | Description | Dependencies |
|--------|-------------|--------------|
| `npm test` | Run all tests (unit + integration) | None |
| `npm run test:unit` | Unit tests only | None |
| `npm run test:integration` | All integration tests | None for mock, API key for real |
| `npm run test:integration:mock` | Mock integration tests | None |
| `npm run test:integration:real` | Real API integration tests | `BENZINGA_API_KEY` env var |
| `npm run test:watch` | Watch mode for all tests | None |
| `npm run test:coverage` | Coverage report for all tests | None |

## Running Tests

### Quick Development Testing
```bash
# Fast feedback loop - unit tests only
npm run test:unit

# Component integration testing - mock-based
npm run test:integration:mock
```

### Full Testing Suite
```bash
# All tests (unit + mock integration)
npm test

# With real API testing (requires API key)
export BENZINGA_API_KEY="your-key-here"
npm test
```

### Real API Testing
```bash
# Set up Benzinga API key
export BENZINGA_API_KEY="your-benzinga-pro-api-key"

# Run real API integration tests
npm run test:integration:real

# Or use the helper script
./scripts/run-integration-tests.sh real
```

## Integration Test Helper Script

The `scripts/run-integration-tests.sh` script provides a convenient way to run integration tests:

```bash
# Run all available integration tests
./scripts/run-integration-tests.sh

# Run only mock-based tests
./scripts/run-integration-tests.sh mock

# Run only real API tests (requires BENZINGA_API_KEY)
./scripts/run-integration-tests.sh real
```

## Test Configuration

### Unit Tests (jest.config.js)
- **Display Name**: "Unit Tests"
- **Test Pattern**: `**/__tests__/**/*.ts`
- **Excludes**: `src/integration-tests/`
- **Coverage**: `coverage/unit/`
- **Timeout**: 5 seconds (default)

### Integration Tests (src/integration-tests/jest.config.js)
- **Display Name**: "Integration Tests"
- **Test Pattern**: `**/*.test.ts` (within integration-tests/)
- **Coverage**: `coverage/integration/`
- **Timeout**: 30-60 seconds
- **Setup**: Custom matchers and utilities

## Custom Matchers (Integration Tests)

Integration tests include custom Jest matchers for common validations:

```typescript
// Stock symbol validation
expect('AAPL').toBeValidStockSymbol();

// Timestamp validation (within 24 hours)
expect(new Date()).toBeValidTimestamp();
```

## Real API Testing Requirements

### Benzinga API
- **Subscription**: Benzinga Pro ($25-50/month)
- **API Key**: Set in `BENZINGA_API_KEY` environment variable
- **Best Testing Times**: Market hours (9:30 AM - 4:00 PM EST)
- **Data Availability**: Higher during earnings season and news events

### Expected Results
- ✅ WebSocket connections to 3 Benzinga streams
- ✅ Real-time data reception (market dependent)
- ✅ Proper data structure validation
- ✅ Focus stock filtering verification
- ✅ Connection health monitoring

## CI/CD Considerations

### Recommended CI Pipeline
1. **Unit Tests**: Always run (fast, no dependencies)
2. **Mock Integration Tests**: Always run (fast, no external dependencies)
3. **Real API Tests**: Optional/manual (requires API keys, slower)

### Environment Variables
- `BENZINGA_API_KEY`: Required for real API tests
- Consider using CI secrets for API keys
- Skip real API tests if keys not available

## Migration Notes

### What Changed
- Moved `BenzingaDataSource.simple.test.ts` → `BenzingaDataSource.integration.test.ts`
- Created new `BenzingaDataSource.real.test.ts` for actual API testing
- Added separate Jest configuration for integration tests
- Updated package.json scripts for better test organization

### Benefits
- **Faster Development**: Unit tests run quickly for immediate feedback
- **Better Organization**: Clear separation between test types
- **Flexible CI/CD**: Can run different test suites based on environment
- **Real API Testing**: Ability to test against actual Benzinga API when needed
- **No API Costs**: Mock tests don't require paid API subscriptions

## Troubleshooting

### Unit Tests Failing
- Check mocks are properly configured
- Verify imports and dependencies
- Ensure proper cleanup in test teardown

### Integration Tests Failing
- **Mock Tests**: Check test data matches expected formats
- **Real API Tests**: Verify API key is set and valid
- **Timeouts**: Increase timeout for slow connections
- **Market Hours**: Real API tests work best during trading hours

### Performance Issues
- Use `npm run test:unit` for fast feedback during development
- Run integration tests less frequently
- Consider parallel test execution for large test suites