# Design Document

## Overview

The Benzinga API Integration is a focused, high-performance Kotlin/Ktor library that provides clean access to Benzinga's financial data APIs. This package is designed as a pure API integration layer with no business logic - it handles connections, authentication, data streaming, and raw data models only.

**Package Scope:**
- Benzinga API authentication and connection management
- Real-time WebSocket streaming for news and earnings
- REST API calls for calendar and historical data
- Raw data models and JSON serialization
- Connection health monitoring and retry logic
- Performance optimization for sub-5-second latency

**Explicitly Out of Scope:**
- Business logic processing (sentiment analysis, signal generation)
- Trading recommendations or decision making
- Data transformation beyond basic parsing
- Integration with other data sources
- UI components or presentation logic

The system uses coroutines for concurrent processing, Koin for dependency injection, and comprehensive integration testing to ensure reliability.

## Architecture

### Technology Stack

**Core Framework:**
- **Language**: Kotlin 1.9+
- **Framework**: Ktor 2.3+ with Netty engine
- **Coroutines**: kotlinx.coroutines for async processing
- **Serialization**: kotlinx.serialization for type-safe JSON handling
- **DI**: Koin 3.4+ for lightweight dependency injection
- **HTTP Client**: Ktor HTTP client with WebSocket support

**Testing:**
- **Framework**: Kotest 5.6+ for BDD-style testing
- **Mocking**: MockK for Kotlin-native mocking
- **Integration**: Real API tests with environment-based configuration

**AWS Integration:**
- **SDK**: AWS SDK for Kotlin
- **Secrets**: AWS Secrets Manager for API key management
- **Configuration**: YAML-based configuration with kotlinx.serialization

### Package Structure

```
benzinga-kotlin/
├── build.gradle.kts                    # Kotlin build configuration
├── gradle.properties                   # Gradle properties
├── settings.gradle.kts                 # Gradle settings
├── README.md                          # Package documentation
├── src/main/kotlin/                   # Main source code
│   ├── com/benzinga/
│   │   ├── client/                    # Core client implementation
│   │   │   ├── BenzingaClient.kt      # Main client interface
│   │   │   ├── BenzingaClientImpl.kt  # Client implementation
│   │   │   └── WebSocketManager.kt    # WebSocket connection management
│   │   ├── models/                    # Data models and DTOs
│   │   │   ├── NewsMessage.kt         # News stream message
│   │   │   ├── EarningsMessage.kt     # Earnings stream message
│   │   │   ├── CalendarEvent.kt       # Calendar API response
│   │   │   └── Signal.kt              # Output signal model
│   │   ├── config/                    # Configuration management
│   │   │   ├── BenzingaConfig.kt      # Configuration data class
│   │   │   └── ConfigLoader.kt        # YAML configuration loader
│   │   ├── di/                        # Dependency injection
│   │   │   └── BenzingaModule.kt      # Koin DI module
│   │   └── utils/                     # Utility classes
│   │       ├── ConnectionUtils.kt     # Connection management utilities
│   │       └── SerializationUtils.kt  # JSON serialization helpers
├── src/test/kotlin/                   # Unit tests
│   ├── com/benzinga/
│   │   ├── client/                    # Client unit tests
│   │   ├── models/                    # Model tests
│   │   └── utils/                     # Utility tests
├── src/integTest/kotlin/              # Integration tests
│   ├── com/benzinga/
│   │   ├── RealApiIntegrationTest.kt  # Real API integration tests
│   │   ├── MockApiIntegrationTest.kt  # Mock-based integration tests
│   │   └── PerformanceTest.kt         # Performance and latency tests
├── src/main/resources/                # Resources
│   ├── application.conf               # Ktor configuration
│   └── benzinga-config.yaml          # Default configuration
└── src/test/resources/                # Test resources
    ├── test-config.yaml              # Test configuration
    └── mock-responses/               # Mock API responses
        ├── news-sample.json
        ├── earnings-sample.json
        └── calendar-sample.json
```

## Core Components

### 1. BenzingaClient Interface

```kotlin
interface BenzingaClient {
    suspend fun connect(focusStocks: List<String>): Result<Unit>
    suspend fun disconnect(): Result<Unit>
    
    fun subscribeToNews(): Flow<NewsMessage>
    fun subscribeToEarnings(): Flow<EarningsMessage>
    suspend fun fetchEarningsCalendar(
        symbols: List<String>, 
        dateFrom: LocalDate
    ): Result<List<CalendarEvent>>
    
    fun getConnectionHealth(): ConnectionHealth
    fun getMetrics(): ConnectionMetrics
}
```

### 2. Data Models

```kotlin
@Serializable
data class NewsMessage(
    val id: String,
    val title: String,
    val content: String,
    val author: String,
    val created: Instant,
    val tickers: List<String>,
    val channels: List<String>,
    val tags: List<String>,
    val url: String
)

@Serializable
data class EarningsMessage(
    val id: String,
    val symbol: String,
    val date: LocalDate,
    val period: String,
    val eps: EarningsData,
    val revenue: RevenueData,
    val guidance: GuidanceData?
)

@Serializable
data class EarningsData(
    val actual: BigDecimal,
    val estimate: BigDecimal,
    val prior: BigDecimal
)

// Raw data models - no business logic processing
@Serializable
data class CalendarEvent(
    val id: String,
    val symbol: String,
    val date: LocalDate,
    val time: String?,
    val period: String,
    val eps: EarningsData?,
    val revenue: RevenueData?,
    val guidance: GuidanceData?
)

@Serializable
data class RevenueData(
    val actual: BigDecimal?,
    val estimate: BigDecimal?,
    val prior: BigDecimal?
)

@Serializable
data class GuidanceData(
    val type: String,
    val value: String,
    val period: String
)
```

### 3. Configuration Management

```kotlin
@Serializable
data class BenzingaConfig(
    val apiKey: String,
    val focusStocks: List<String> = listOf("AAPL", "TSLA", "NVDA"),
    val enableNewsStream: Boolean = true,
    val enableEarningsStream: Boolean = true,
    val wsTimeout: Duration = 30.seconds,
    val maxReconnectAttempts: Int = 5,
    val reconnectDelay: Duration = 5.seconds
)

class ConfigLoader {
    suspend fun loadFromYaml(path: String): BenzingaConfig {
        // Implementation using kotlinx.serialization
    }
    
    suspend fun loadFromAws(secretName: String): BenzingaConfig {
        // Implementation using AWS SDK for Kotlin
    }
}
```

### 4. WebSocket Management

```kotlin
class WebSocketManager(
    private val httpClient: HttpClient,
    private val config: BenzingaConfig
) {
    private val connectionState = AtomicReference(ConnectionState.DISCONNECTED)
    private val reconnectAttempts = AtomicInteger(0)
    
    suspend fun connectNewsStream(focusStocks: List<String>): Flow<NewsMessage> = flow {
        val url = "wss://api.benzinga.com/api/v1/news/stream?token=${config.apiKey}&tickers=${focusStocks.joinToString(",")}"
        
        httpClient.webSocket(url) {
            connectionState.set(ConnectionState.CONNECTED)
            reconnectAttempts.set(0)
            
            for (frame in incoming) {
                when (frame) {
                    is Frame.Text -> {
                        try {
                            val message = Json.decodeFromString<NewsMessage>(frame.readText())
                            emit(message)
                        } catch (e: Exception) {
                            // Log parsing error
                        }
                    }
                    is Frame.Close -> {
                        connectionState.set(ConnectionState.DISCONNECTED)
                        handleReconnection()
                    }
                }
            }
        }
    }
    
    private suspend fun handleReconnection() {
        val attempts = reconnectAttempts.incrementAndGet()
        if (attempts <= config.maxReconnectAttempts) {
            val delay = config.reconnectDelay * (2.0.pow(attempts - 1)).toLong()
            delay(delay)
            // Trigger reconnection
        }
    }
}
```

### 5. Koin DI Module

```kotlin
val benzingaModule = module {
    single<HttpClient> {
        HttpClient(CIO) {
            install(WebSockets) {
                pingInterval = 30_000
            }
            install(ContentNegotiation) {
                json(Json {
                    ignoreUnknownKeys = true
                    isLenient = true
                })
            }
            install(HttpTimeout) {
                requestTimeoutMillis = 30_000
                connectTimeoutMillis = 10_000
                socketTimeoutMillis = 30_000
            }
        }
    }
    
    single<BenzingaConfig> {
        // Load from environment or configuration file
        BenzingaConfig(
            apiKey = System.getenv("BENZINGA_API_KEY") ?: "",
            focusStocks = System.getenv("FOCUS_STOCKS")?.split(",") ?: listOf("AAPL", "TSLA", "NVDA")
        )
    }
    
    single<WebSocketManager> { WebSocketManager(get(), get()) }
    single<BenzingaClient> { BenzingaClientImpl(get(), get(), get()) }
}
```

## Integration Testing Strategy

### 1. Mock-Based Integration Tests

```kotlin
class MockApiIntegrationTest : FunSpec({
    
    val mockEngine = MockEngine { request ->
        when (request.url.toString()) {
            "wss://api.benzinga.com/api/v1/news/stream" -> {
                respond(
                    content = loadMockResponse("news-sample.json"),
                    status = HttpStatusCode.OK,
                    headers = headersOf(HttpHeaders.ContentType, "application/json")
                )
            }
            else -> respond("", HttpStatusCode.NotFound)
        }
    }
    
    val testClient = HttpClient(mockEngine) {
        install(WebSockets)
        install(ContentNegotiation) { json() }
    }
    
    test("should receive and parse news messages") {
        val benzingaClient = BenzingaClientImpl(testClient, mockConfig, mockWebSocketManager)
        
        benzingaClient.connect(listOf("AAPL", "TSLA")).shouldBeSuccess()
        
        val messages = benzingaClient.subscribeToNews().take(5).toList()
        
        messages shouldHaveSize 5
        messages.forEach { message ->
            message.tickers shouldContainAnyOf listOf("AAPL", "TSLA")
            message.title shouldNotBeEmpty()
            message.created shouldNotBe null
        }
    }
})
```

### 2. Real API Integration Tests

```kotlin
class RealApiIntegrationTest : FunSpec({
    
    val apiKey = System.getenv("BENZINGA_API_KEY")
    
    test("should connect to real Benzinga WebSocket streams").config(
        enabled = apiKey != null,
        timeout = 60.seconds
    ) {
        val config = BenzingaConfig(
            apiKey = apiKey!!,
            focusStocks = listOf("AAPL", "TSLA", "NVDA")
        )
        
        val benzingaClient = BenzingaClientImpl(realHttpClient, config, realWebSocketManager)
        
        benzingaClient.connect(config.focusStocks).shouldBeSuccess()
        
        val startTime = System.currentTimeMillis()
        val messages = mutableListOf<NewsMessage>()
        
        // Collect messages for 30 seconds
        withTimeout(30.seconds) {
            benzingaClient.subscribeToNews()
                .onEach { message ->
                    messages.add(message)
                    val latency = System.currentTimeMillis() - message.created.toEpochMilli()
                    latency shouldBeLessThan 5000 // 5 second max latency
                }
                .collect()
        }
        
        messages shouldNotBeEmpty()
        messages.forEach { message ->
            message.tickers shouldContainAnyOf config.focusStocks
            message.title shouldNotBeEmpty()
        }
    }
    
    test("should fetch earnings calendar data").config(
        enabled = apiKey != null
    ) {
        val config = BenzingaConfig(apiKey = apiKey!!)
        val benzingaClient = BenzingaClientImpl(realHttpClient, config, realWebSocketManager)
        
        val result = benzingaClient.fetchEarningsCalendar(
            symbols = listOf("AAPL", "TSLA"),
            dateFrom = LocalDate.now()
        )
        
        result.shouldBeSuccess()
        val events = result.getOrThrow()
        
        events.forEach { event ->
            event.symbol shouldBeIn listOf("AAPL", "TSLA")
            event.date shouldBeGreaterThanOrEqualTo LocalDate.now()
        }
    }
})
```

### 3. Performance Tests

```kotlin
class PerformanceTest : FunSpec({
    
    test("should maintain sub-second message parsing") {
        val benzingaClient = createTestClient()
        
        repeat(100) {
            val startTime = System.nanoTime()
            
            // Test JSON parsing performance
            val message = Json.decodeFromString<NewsMessage>(sampleNewsJson)
            
            val processingTime = (System.nanoTime() - startTime) / 1_000_000 // Convert to milliseconds
            
            processingTime shouldBeLessThan 50 // 50ms max for JSON parsing
            message.title shouldNotBeEmpty()
        }
    }
    
    test("should handle concurrent WebSocket connections") {
        val benzingaClient = createTestClient()
        
        val jobs = (1..10).map { index ->
            async {
                benzingaClient.subscribeToNews()
                    .take(10)
                    .collect { message ->
                        message.tickers shouldNotBeEmpty()
                    }
            }
        }
        
        jobs.awaitAll()
    }
})
```

## Error Handling and Resilience

### Connection Management

```kotlin
sealed class ConnectionState {
    object DISCONNECTED : ConnectionState()
    object CONNECTING : ConnectionState()
    object CONNECTED : ConnectionState()
    object RECONNECTING : ConnectionState()
    object FAILED : ConnectionState()
}

class ConnectionManager {
    private val state = AtomicReference(ConnectionState.DISCONNECTED)
    private val healthStatus = AtomicReference(HealthStatus.UNKNOWN)
    
    suspend fun handleConnectionError(error: Throwable) {
        when (error) {
            is ConnectTimeoutException -> {
                state.set(ConnectionState.RECONNECTING)
                scheduleReconnection()
            }
            is UnauthorizedException -> {
                state.set(ConnectionState.FAILED)
                healthStatus.set(HealthStatus.UNHEALTHY)
                // Don't retry for auth errors
            }
            else -> {
                state.set(ConnectionState.RECONNECTING)
                scheduleReconnection()
            }
        }
    }
    
    private suspend fun scheduleReconnection() {
        // Exponential backoff implementation
    }
}
```

### Circuit Breaker Pattern

```kotlin
class CircuitBreaker(
    private val failureThreshold: Int = 5,
    private val recoveryTimeout: Duration = 60.seconds
) {
    private val failureCount = AtomicInteger(0)
    private val lastFailureTime = AtomicLong(0)
    private val state = AtomicReference(CircuitState.CLOSED)
    
    suspend fun <T> execute(operation: suspend () -> T): Result<T> {
        return when (state.get()) {
            CircuitState.OPEN -> {
                if (shouldAttemptReset()) {
                    state.set(CircuitState.HALF_OPEN)
                    executeOperation(operation)
                } else {
                    Result.failure(CircuitBreakerOpenException())
                }
            }
            CircuitState.HALF_OPEN -> executeOperation(operation)
            CircuitState.CLOSED -> executeOperation(operation)
        }
    }
    
    private suspend fun <T> executeOperation(operation: suspend () -> T): Result<T> {
        return try {
            val result = operation()
            onSuccess()
            Result.success(result)
        } catch (e: Exception) {
            onFailure()
            Result.failure(e)
        }
    }
}
```

## Deployment and Configuration

### Gradle Build Configuration

```kotlin
// build.gradle.kts
plugins {
    kotlin("jvm") version "1.9.10"
    kotlin("plugin.serialization") version "1.9.10"
    application
}

dependencies {
    // Ktor
    implementation("io.ktor:ktor-client-core:2.3.4")
    implementation("io.ktor:ktor-client-cio:2.3.4")
    implementation("io.ktor:ktor-client-websockets:2.3.4")
    implementation("io.ktor:ktor-client-content-negotiation:2.3.4")
    implementation("io.ktor:ktor-serialization-kotlinx-json:2.3.4")
    
    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.7.3")
    
    // Serialization
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.6.0")
    
    // Dependency Injection
    implementation("io.insert-koin:koin-core:3.4.3")
    
    // AWS SDK
    implementation("aws.sdk.kotlin:secretsmanager:0.34.0")
    
    // Logging
    implementation("ch.qos.logback:logback-classic:1.4.11")
    implementation("io.github.microutils:kotlin-logging-jvm:3.0.5")
    
    // Testing
    testImplementation("io.kotest:kotest-runner-junit5:5.7.2")
    testImplementation("io.kotest:kotest-assertions-core:5.7.2")
    testImplementation("io.mockk:mockk:1.13.7")
    testImplementation("io.ktor:ktor-client-mock:2.3.4")
    
    // Integration Testing
    testImplementation("org.testcontainers:junit-jupiter:1.19.0")
}

tasks.withType<Test> {
    useJUnitPlatform()
}

// Separate integration test source set
sourceSets {
    create("integTest") {
        kotlin.srcDir("src/integTest/kotlin")
        resources.srcDir("src/integTest/resources")
        compileClasspath += sourceSets.main.get().output + sourceSets.test.get().output
        runtimeClasspath += sourceSets.main.get().output + sourceSets.test.get().output
    }
}

val integTestImplementation by configurations.getting {
    extendsFrom(configurations.testImplementation.get())
}

task<Test>("integrationTest") {
    description = "Runs integration tests."
    group = "verification"
    testClassesDirs = sourceSets["integTest"].output.classesDirs
    classpath = sourceSets["integTest"].runtimeClasspath
    shouldRunAfter("test")
}
```

### Environment Configuration

```yaml
# benzinga-config.yaml
benzinga:
  apiKey: ${BENZINGA_API_KEY}
  focusStocks:
    - AAPL
    - TSLA
    - NVDA
  streams:
    news:
      enabled: true
      url: "wss://api.benzinga.com/api/v1/news/stream"
    earnings:
      enabled: true
      url: "wss://api.benzinga.com/api/v1/earnings/stream"
  connection:
    timeout: 30s
    maxReconnectAttempts: 5
    reconnectDelay: 5s
  processing:
    enableSentimentAnalysis: true
    confidenceThreshold: 0.7
```

This design provides a robust, high-performance Kotlin/Ktor implementation of the Benzinga API integration with comprehensive testing and production-ready error handling.