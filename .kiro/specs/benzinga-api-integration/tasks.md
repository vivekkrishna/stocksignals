# Implementation Plan

- [ ] 1. Remove business logic components from benzinga-kotlin package
  - Remove SentimentAnalyzer.kt and its test files (move to main application)
  - Remove EarningsCalculator.kt and its test files (move to main application)  
  - Remove Signal.kt models (NewsSignal, EarningsSignal - move to main application)
  - Keep only raw data models (NewsMessage, EarningsMessage, CalendarEvent)
  - _Requirements: 1.1, 1.2_

- [ ] 2. Refactor data models to focus on raw API data
- [ ] 2.1 Update existing data models
  - Ensure NewsMessage contains only raw Benzinga API fields
  - Ensure EarningsMessage contains only raw earnings data without processing
  - Add CalendarEvent data class if missing for REST API responses
  - _Requirements: 2.1, 2.2_

- [ ] 2.2 Update JSON serialization
  - Review and update existing serialization annotations
  - Remove any business logic from data model classes
  - Test serialization/deserialization with real Benzinga API responses
  - _Requirements: 2.1, 2.2_

- [ ] 3. Review and update configuration management
- [ ] 3.1 Review existing BenzingaConfig implementation
  - Ensure configuration focuses only on API connection settings
  - Remove any business logic configuration (sentiment thresholds, etc.)
  - Validate that all required API connection fields are present
  - _Requirements: 1.3, 3.1_

- [ ] 3.2 Review ConfigLoader implementation
  - Ensure YAML and AWS Secrets loading works correctly
  - Test configuration loading with real environment variables
  - Update any configuration that includes business logic settings
  - _Requirements: 1.3, 3.1_

- [ ] 4. Review and update WebSocket connection management
- [ ] 4.1 Review existing WebSocketManager
  - Ensure WebSocketManager focuses only on connection management
  - Remove any message processing or signal generation logic
  - Verify connection state management and health monitoring
  - _Requirements: 1.1, 1.4, 3.2_

- [ ] 4.2 Review reconnection and error handling
  - Test existing reconnection logic with real API connections
  - Ensure error handling doesn't include business logic decisions
  - Verify exponential backoff and circuit breaker patterns
  - _Requirements: 1.4, 3.2_

- [ ] 5. Update BenzingaClient implementation
- [ ] 5.1 Refactor BenzingaClientImpl interface
  - Update methods to return raw NewsMessage and EarningsMessage instead of Signals
  - Remove any signal processing or business logic from client methods
  - Ensure clean separation between API integration and business logic
  - _Requirements: 1.1, 1.2, 2.1, 2.2_

- [ ] 5.2 Review REST API methods
  - Ensure fetchEarningsCalendar returns raw API data
  - Remove any data transformation beyond basic parsing
  - Test REST API methods with real Benzinga API endpoints
  - _Requirements: 2.3_

- [ ] 6. Update dependency injection configuration
- [ ] 6.1 Clean up BenzingaModule
  - Remove SentimentAnalyzer and EarningsCalculator from DI container
  - Ensure only API integration components are wired up
  - Update Application.kt to reflect cleaner scope
  - _Requirements: 1.3, 3.1_

- [ ] 6.2 Test component integration
  - Verify all API integration components work together
  - Test that no business logic is embedded in the integration layer
  - Ensure clean interfaces for consuming applications
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 7. Update and clean up unit tests
- [ ] 7.1 Remove business logic tests
  - Remove SentimentAnalyzerTest.kt and EarningsCalculatorTest.kt
  - Update remaining tests to focus on API integration only
  - Ensure tests validate raw data parsing, not business logic
  - _Requirements: 2.1, 2.2_

- [ ] 7.2 Update client component tests
  - Update tests to verify raw message handling instead of signal processing
  - Remove any tests that validate business logic decisions
  - Focus tests on connection management and data parsing
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 8. Update integration tests
- [ ] 8.1 Review mock-based integration tests
  - Update MockApiIntegrationTest to test raw message flow
  - Remove any signal processing validation from tests
  - Focus on API connection and data parsing validation
  - _Requirements: 1.1, 1.2, 1.4_

- [ ] 8.2 Update real API integration tests
  - Update RealApiIntegrationTest to validate raw API data
  - Remove business logic validation from integration tests
  - Ensure tests measure API latency, not processing time
  - _Requirements: 1.1, 1.2, 2.3, 3.3_

- [ ] 9. Review performance tests
- [ ] 9.1 Update latency and throughput tests
  - Focus performance tests on JSON parsing and network latency
  - Remove any business logic processing from performance measurements
  - Validate that API integration meets sub-5-second latency requirements
  - _Requirements: 3.3_

- [ ] 9.2 Verify connection resilience tests
  - Ensure resilience tests focus on connection management only
  - Remove any business logic from resilience testing
  - Validate connection recovery and circuit breaker patterns
  - _Requirements: 1.4, 3.2_

- [ ] 10. Update documentation
- [ ] 10.1 Update README with cleaner scope
  - Document the package as pure API integration library
  - Remove any business logic examples from documentation
  - Add clear examples of consuming raw NewsMessage and EarningsMessage data
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 10.2 Update inline documentation
  - Remove business logic references from KDoc comments
  - Focus documentation on API integration capabilities
  - Add examples showing how to consume raw data in other applications
  - _Requirements: 1.1, 1.2, 1.3_