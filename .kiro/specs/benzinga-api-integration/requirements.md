# Requirements Document

## Introduction

The current Benzinga API integration is incomplete - the `BenzingaSignalDataSource.ts` contains only stub methods with TODO comments and no actual API calls are being made. A complete implementation exists in the temp-backup folder that needs to be integrated into the current system. 

**This Phase 1 implementation focuses on Tier 1 APIs** for MVP with real-time WebSocket connections and comprehensive integration testing.

## Complete Benzinga API Portfolio

### **🔥 TIER 1 - Phase 1 Implementation** (This Spec)
- ✅ **News WebSocket Stream** - Real-time breaking news (1-5s latency)
- ✅ **Earnings WebSocket Stream** - Real-time earnings data (1-3s latency)  
- ✅ **Earnings Calendar REST API** - Pre-computation support (on-demand)

### **⚡ TIER 2 - Future Phases**
- 🔮 **Analyst Insights WebSocket** - Rating change signals
- 🔮 **News REST API** - Historical context and fallback
- 🔮 **Analyst Insights REST API** - Consensus analysis

### **📈 TIER 3 - Advanced Features**
- 🔮 **Options Flow API** - Sentiment and unusual activity
- 🔮 **Economic Calendar Stream** - Macro event signals
- 🔮 **Dividend API** - Dividend-focused signals

### **🧬 TIER 4 - Specialized Use Cases**
- 🔮 **FDA Calendar API** - Biotech/pharma signals
- 🔮 **Economic Calendar API** - Macro economic signals

## Phase 1 Architecture Overview

**Phase 1 implements Kotlin/Ktor backend** with **2 WebSocket connections + 1 REST API** and **server-side filtering**:

### **Kotlin/Ktor Technology Stack**
- **Language**: Kotlin with coroutines for async processing
- **Framework**: Ktor (lightweight, high-performance)
- **WebSocket Client**: Ktor WebSocket client with Netty engine
- **HTTP Client**: Ktor HTTP client for REST API calls
- **Dependency Injection**: Koin (Kotlin-native DI)
- **Testing**: Kotest + MockK for integration tests
- **Build**: Gradle with Kotlin DSL

### **Real-Time WebSocket Streams**
- **News Stream**: `wss://api.benzinga.com/api/v1/news/stream?token=API_KEY&tickers=AAPL,TSLA,NVDA`
  - **Expected Latency**: 1-5 seconds from event to delivery
  - **Peak Performance**: 1-2 seconds for automated earnings processing
  - **Typical Performance**: 2-3 seconds for breaking news
  - **Implementation**: Kotlin coroutines with Flow<NewsSignal>

- **Earnings Stream**: `wss://api.benzinga.com/api/v1/earnings/stream?token=API_KEY&symbols=AAPL,TSLA,NVDA`
  - **Expected Latency**: 1-3 seconds from earnings release
  - **Data Structure**: EPS actual/estimate, revenue, guidance
  - **Processing Time**: <0.5s for beat/miss calculation
  - **Implementation**: Kotlin coroutines with Flow<EarningsSignal>

### **REST API for Pre-computation**
- **Earnings Calendar**: `https://api.benzinga.com/api/v1/calendar/earnings?token=API_KEY&symbols=AAPL,TSLA,NVDA`
  - **Usage**: Pre-load upcoming earnings for scenario caching
  - **Frequency**: Daily batch updates via Kotlin coroutines
  - **Response Time**: <2 seconds with Ktor HTTP client

### **Dependency Injection & Configuration**
- **Stock List**: Injected via Koin DI (configurable focus stocks)
- **API Key**: Injected via AWS SDK for Kotlin or environment variables
- **Configuration**: Loaded from YAML config with kotlinx.serialization
- **Interface**: Implements `SignalDataSource` interface for seamless integration

## Requirements

### Requirement 1: Real-Time News WebSocket Stream (Kotlin/Ktor)

**User Story:** As a stock trading assistant user, I want real-time news data from Benzinga with 1-5 second latency, so that I can receive immediate notifications about market-moving events for my configurable focus stocks.

#### Acceptance Criteria

1. WHEN the Kotlin service starts with Koin-injected stock list THEN it SHALL establish WebSocket connection using Ktor client to `wss://api.benzinga.com/api/v1/news/stream` with server-side filtering
2. WHEN news is received within 1-5 seconds THEN the Kotlin coroutine SHALL process and emit Flow<NewsSignal> objects for each mentioned stock
3. WHEN news contains guidance keywords THEN the Kotlin service SHALL detect using regex patterns and flag with confidence ≥0.8
4. WHEN WebSocket connection fails THEN the Kotlin service SHALL use exponential backoff with coroutine delay up to 5 attempts
5. WHEN news sentiment is detected THEN the Kotlin service SHALL classify using keyword analysis and emit typed sealed class results

### Requirement 2: Real-Time Earnings WebSocket Stream (Kotlin/Ktor)

**User Story:** As a stock trading assistant user, I want real-time earnings data from Benzinga with 1-3 second latency, so that I can get immediate updates on earnings beats/misses and guidance changes for my Koin-injected focus stocks.

#### Acceptance Criteria

1. WHEN the Kotlin service starts with Koin-injected stock list THEN it SHALL establish WebSocket connection using Ktor client to `wss://api.benzinga.com/api/v1/earnings/stream`
2. WHEN earnings data is received within 1-3 seconds THEN the Kotlin coroutine SHALL parse using kotlinx.serialization and emit Flow<EarningsSignal>
3. WHEN earnings data is received THEN the Kotlin service SHALL calculate beat percentage using BigDecimal for precision
4. WHEN earnings contain guidance ranges THEN the Kotlin service SHALL parse using regex and create typed data classes
5. WHEN earnings are processed within <0.5s using coroutines THEN it SHALL calculate impact score with weighted formula
6. WHEN earnings are processed THEN the Kotlin service SHALL classify using sealed class EarningsResult (Beat, Miss, Inline)

### Requirement 3: Earnings Calendar REST API for Pre-computation (Kotlin/Ktor)

**User Story:** As a system administrator, I want to pre-load upcoming earnings data using Kotlin coroutines, so that the system can prepare scenario caches and improve signal generation speed for known events.

#### Acceptance Criteria

1. WHEN the Kotlin service performs daily batch updates THEN it SHALL use Ktor HTTP client to call earnings calendar API with Koin-injected focus stocks
2. WHEN earnings calendar data is received within <2 seconds THEN the Kotlin service SHALL deserialize using kotlinx.serialization and create typed data classes
3. WHEN upcoming earnings are identified THEN the Kotlin service SHALL pre-compute scenario cache using coroutines for beat/miss/inline scenarios
4. WHEN earnings calendar is updated THEN the Kotlin service SHALL store data using typed LocalDate, BigDecimal for estimates, and enum for importance
5. WHEN API call fails THEN the Kotlin service SHALL retry using exponential backoff with coroutine delay up to 3 attempts before structured logging

### Requirement 4: Reliable Connection Management (Kotlin/Ktor)

**User Story:** As a system administrator, I want reliable connection management with health monitoring using Kotlin coroutines, so that the system maintains data flow even during network issues.

#### Acceptance Criteria

1. WHEN any of the 2 WebSocket streams disconnects THEN the Kotlin service SHALL use coroutine-based exponential backoff (5s, 10s, 20s, 40s, 80s) with delay()
2. WHEN max reconnection attempts (5) are reached THEN the Kotlin service SHALL update atomic connection state and emit structured logs
3. WHEN connection health drops below 50% THEN the Kotlin service SHALL expose health status via Ktor health check endpoint
4. WHEN streams reconnect successfully THEN the Kotlin service SHALL reset AtomicInteger counters and emit success metrics
5. WHEN connection timeout occurs (>30s) THEN the Kotlin service SHALL cancel coroutine scope and trigger reconnection logic

### Requirement 5: System Integration with Koin Dependency Injection

**User Story:** As a developer, I want proper integration with Koin DI and Kotlin architecture, so that Benzinga data flows through the established data pipeline with configurable stock lists.

#### Acceptance Criteria

1. WHEN BenzingaSignalDataSource is instantiated via Koin DI THEN it SHALL implement SignalDataSource interface and accept injected configuration
2. WHEN data is received THEN it SHALL emit typed Signal sealed classes with symbol, timestamp, type, data, source, and confidence fields
3. WHEN the data source is registered THEN it SHALL work with Kotlin DataSourceFactory and be discoverable via Koin module
4. WHEN configuration is loaded THEN it SHALL read API key from AWS SDK for Kotlin and stock list from YAML config using kotlinx.serialization
5. WHEN API key is missing or invalid THEN the Kotlin service SHALL throw typed exceptions and prevent startup with clear error messages

### Requirement 6: Comprehensive Integration Testing (Kotest/MockK)

**User Story:** As a developer, I want comprehensive integration tests using Kotest and MockK, so that I can verify the Benzinga API integration works correctly with real API calls and mock scenarios.

#### Acceptance Criteria

1. WHEN integration tests run THEN they SHALL use Kotest framework with both mock-based tests (MockK) and real API tests
2. WHEN real API tests run with valid BENZINGA_API_KEY THEN they SHALL connect to actual WebSocket streams using Ktor test client and verify data reception
3. WHEN mock tests run THEN they SHALL use MockK to simulate WebSocket messages and verify proper Signal emission and data parsing
4. WHEN connection failure scenarios are tested THEN they SHALL verify coroutine-based reconnection logic, exponential backoff, and health status
5. WHEN integration tests complete THEN they SHALL verify end-to-end data flow from WebSocket message to typed Signal emission with confidence scoring