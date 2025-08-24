# Design Document

## Overview

The Benzinga Client Enhancement transforms the existing Kotlin client into a production-ready component that serves as the primary data ingestion point for the Stock Adaptors AI System. Based on comprehensive research of Benzinga's APIs and documentation, this design leverages **Benzinga's Calendar Earnings WebSocket Stream** as the primary data source for sub-second trading signals.

**Key Design Principles:**
- **Speed First**: 1-5 second delivery from Benzinga + <1 second processing = <6 second total signal time
- **Focus Stock Optimization**: Server-side ticker filtering for 40-50x bandwidth reduction
- **Multi-Stream Architecture**: Earnings, News, and Analyst Insights streams with unified processing
- **Resilience**: Circuit breaker patterns with REST API fallback
- **Cost Efficiency**: Professional-grade data at $50/month vs $2000+ institutional alternatives

**Technology Stack:**
- **Core**: Kotlin with coroutines for high-performance async processing
- **Primary WebSocket**: `wss://api.benzinga.com/api/v2.1/calendar/earnings/stream` (Priority)
- **Secondary WebSockets**: News and Analyst Insights streams
- **REST Fallback**: Calendar and News REST APIs for reliability
- **Event Publishing**: Kafka producer for system integration
- **Monitoring**: Micrometer for metrics collection
- **Configuration**: Focus stock filtering with cost optimization

## Architecture

### High-Level Component Architecture

```mermaid
graph TB
    subgraph "Benzinga Client Component"
        subgraph "Connection Layer"
            A[WebSocket Manager] --> B[News Stream]
            A --> C[Earnings Stream]
            A --> D[Analyst Insights Stream]
        end
        
        subgraph "Processing Layer"
            B --> E[Message Parser]
            C --> E
            D --> E
            E --> F[Data Validator]
            F --> G[Event Classifier]
        end
        
        subgraph "Output Layer"
            G --> H[Kafka Publisher]
            G --> I[Metrics Collector]
            G --> J[Health Monitor]
        end
        
        subgraph "Management Layer"
            K[Configuration Manager] --> A
            K --> H
            L[Circuit Breaker] --> A
            M[Retry Handler] --> A
        end
    end
    
    subgraph "External Systems"
        N[Benzinga API] --> A
        H --> O[Kafka Event Bus]
        I --> P[Metrics System]
        J --> Q[Health Monitoring]
    end
    
    %% Timing annotations
    E -.->|<20ms| F
    F -.->|<10ms| G
    G -.->|<20ms| H
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant BA as Benzinga API
    participant WM as WebSocket Manager
    participant MP as Message Parser
    participant DV as Data Validator
    participant EC as Event Classifier
    participant KP as Kafka Publisher
    participant MC as Metrics Collector

    Note over BA,MC: Real-Time Data Processing Flow

    BA->>WM: WebSocket message
    Note over WM: Receive raw message (T+0ms)
    
    WM->>MP: Raw message data
    Note over MP: Parse JSON structure (T+5ms)
    
    MP->>DV: Parsed data object
    Note over DV: Validate required fields (T+15ms)
    
    DV->>EC: Validated data
    Note over EC: Classify event type and priority (T+25ms)
    
    par Event Publishing
        EC->>KP: Market event
        Note over KP: Publish to Kafka (T+35ms)
        KP->>MC: Publishing metrics
    and Metrics Collection
        EC->>MC: Processing metrics
        Note over MC: Record latency and throughput (T+40ms)
    end
    
    Note over BA,MC: Total Processing Time: <50ms
```

### Error Handling and Resilience

```mermaid
stateDiagram-v2
    [*] --> Connecting
    Connecting --> Connected : Connection Success
    Connecting --> Failed : Connection Failed
    
    Connected --> Processing : Receiving Data
    Processing --> Connected : Normal Operation
    Processing --> Degraded : Parsing Errors
    Processing --> Failed : Critical Error
    
    Degraded --> Connected : Error Recovery
    Degraded --> Failed : Too Many Errors
    
    Failed --> Connecting : Retry Attempt
    Failed --> CircuitOpen : Max Retries Exceeded
    
    CircuitOpen --> Connecting : Circuit Reset Timer
    
    note right of Processing
        <50ms processing target
        Concurrent stream handling
        Automatic error recovery
    end note
    
    note right of Failed
        Exponential backoff
        Circuit breaker pattern
        Health status reporting
    end note
```

## Configuration-Driven Dependency Injection

### Current State Analysis

The existing application has a Koin dependency injection setup but suffers from several issues:
- Hard-coded stock lists in `Application` and `TerminalStreamer` classes
- `BenzingaConfig` is injected but not used in main application logic
- Command line argument parsing doesn't fall back to configuration
- Stream and connection settings are not leveraged from config

### Enhanced Dependency Injection Architecture

```mermaid
graph TB
    subgraph "Dependency Injection Container (Koin)"
        A[BenzingaConfig] --> B[BenzingaClient]
        E[HttpClient] --> B
        F[ConfigLoader] --> A
        G[EarningsSignalGenerator] --> H[Application]
        G --> I[TerminalStreamer]
        B --> H
        B --> I
    end
    
    subgraph "Configuration Sources"
        J[benzinga-config.yaml] --> F
        K[Environment Variables] --> F
        L[Command Line Args] --> M[ArgumentParser]
    end
    
    subgraph "Application Classes (Config-Agnostic)"
        H --> N[Uses BenzingaClient API]
        I --> O[Uses BenzingaClient API]
        M --> H
        M --> I
    end
```

### Configuration Injection Strategy

The key insight is that **only BenzingaClient should know about BenzingaConfig**. Application classes should be configuration-agnostic and work through the BenzingaClient interface.

```kotlin
// Clean Application class - no config dependency
class Application : KoinComponent {
    private val benzingaClient: BenzingaClient by inject()
    private val signalGenerator: EarningsSignalGenerator by inject()

    fun run() = runBlocking {
        logger.info { "🚀 Starting Benzinga Kotlin Client..." }

        try {
            // BenzingaClient handles all config internally
            val result = benzingaClient.connect()
            
            if (result.isSuccess) {
                logger.info { "✅ Connected to Benzinga streams" }

                // Subscribe to earnings - client handles stream config internally
                benzingaClient
                    .subscribeToEarnings()
                    .take(10)
                    .collect { message ->
                        // Process message...
                        val signal = signalGenerator.generateSignal(message)
                        // ... rest of processing
                    }
            }
        } catch (e: Exception) {
            logger.error(e) { "💥 Application error" }
        }
    }
}

// Clean TerminalStreamer - config handled by client
class TerminalStreamer : KoinComponent {
    private val benzingaClient: BenzingaClient by inject()

    fun streamStocks(commandLineStocks: List<String>?) = runBlocking {
        println("🚀 Starting real-time stock streaming")
        
        try {
            // Pass stocks to client, let it handle config fallback
            val result = benzingaClient.connect(commandLineStocks)
            
            if (result.isSuccess) {
                println("✅ Connected to Benzinga API")
                
                // Client handles all stream configuration
                benzingaClient.subscribeToEarnings().collect { message ->
                    // Display formatted output...
                }
            }
        } catch (e: Exception) {
            println("❌ Error: ${e.message}")
        }
    }
}
```

### Enhanced Dependency Module

```kotlin
val benzingaModule = module {
    
    // Configuration loading (internal to DI container)
    single<ConfigLoader> { ConfigLoader() }
    
    single<BenzingaConfig> {
        val configLoader = get<ConfigLoader>()
        
        try {
            val configPath = System.getenv("BENZINGA_CONFIG_PATH") 
                ?: "src/main/resources/benzinga-config.yaml"
            
            runCatching { 
                runBlocking { 
                    configLoader.loadFromYaml(configPath) 
                }
            }.getOrElse {
                logger.warn { "Failed to load YAML config, falling back to environment variables" }
                configLoader.loadFromEnvironment()
            }
        } catch (e: Exception) {
            logger.error(e) { "Failed to load configuration" }
            throw ConfigurationException("Unable to load BenzingaConfig", e)
        }
    }
    
    // HTTP Client configured by BenzingaConfig
    single<HttpClient> {
        val config = get<BenzingaConfig>()
        HttpClient(CIO) {
            install(WebSockets) {
                pingInterval = config.connection.heartbeatInterval.inWholeMilliseconds
                maxFrameSize = Long.MAX_VALUE
            }
            
            install(ContentNegotiation) {
                json(Json {
                    ignoreUnknownKeys = true
                    isLenient = true
                    prettyPrint = false
                    encodeDefaults = true
                })
            }
            
            // Use config timeout settings
            install(HttpTimeout) {
                requestTimeoutMillis = config.connection.timeout.inWholeMilliseconds
                connectTimeoutMillis = config.connection.timeout.inWholeMilliseconds
            }
            
            expectSuccess = false
        }
    }
    
    // Main client - encapsulates all config logic
    single<BenzingaClient> { 
        BenzingaClientImpl(
            httpClient = get(),
            config = get()
        )
    }
    
    // Signal generator as injectable dependency
    single<EarningsSignalGenerator> {
        EarningsSignalGenerator(get<BenzingaClient>())
    }
    
    // Configuration validator (internal)
    single<ConfigValidator> {
        ConfigValidator()
    }
}
```

### Configuration Validation

```kotlin
class ConfigValidator {
    fun validate(config: BenzingaConfig): Result<Unit> {
        val errors = mutableListOf<String>()
        
        // Validate API key
        if (config.apiKey.isBlank()) {
            errors.add("API key is required")
        }
        
        // Validate focus stocks
        if (config.focusStocks.isEmpty()) {
            errors.add("At least one focus stock must be specified")
        }
        
        // Validate stream configuration
        val enabledStreams = config.streams.let { streams ->
            listOfNotNull(
                if (streams.earnings.enabled) "earnings" else null,
                if (streams.news.enabled) "news" else null
            )
        }
        
        if (enabledStreams.isEmpty()) {
            errors.add("At least one stream must be enabled")
        }
        
        // Validate connection settings
        if (config.connection.timeout.isNegative()) {
            errors.add("Connection timeout must be positive")
        }
        
        if (config.connection.maxReconnectAttempts < 0) {
            errors.add("Max reconnect attempts must be non-negative")
        }
        
        return if (errors.isEmpty()) {
            Result.success(Unit)
        } else {
            Result.failure(ConfigurationException("Configuration validation failed: ${errors.joinToString(", ")}"))
        }
    }
}
```

### Enhanced Main Function

```kotlin
fun main(args: Array<String>) {
    // Initialize Koin DI - config validation happens internally
    try {
        startKoin { 
            modules(benzingaModule)
        }
        logger.info { "✅ Dependency injection initialized successfully" }
    } catch (e: Exception) {
        logger.error(e) { "❌ Failed to initialize application: ${e.message}" }
        exitProcess(1)
    }
    
    // Simple argument parsing - no config dependency
    val argumentParser = ArgumentParser()
    val parsedArgs = argumentParser.parse(args)
    
    when (parsedArgs.mode) {
        AppMode.STREAM -> {
            val streamer = TerminalStreamer()
            streamer.streamStocks(parsedArgs.stocks)
        }
        AppMode.STANDARD -> {
            val app = Application()
            app.run()
        }
    }
}

// Clean argument parser - no config dependency
class ArgumentParser {
    fun parse(args: Array<String>): ParsedArguments {
        return when {
            args.isNotEmpty() && args[0] == "stream" -> {
                val stocks = if (args.size > 1 && args[1].startsWith("--stocks=")) {
                    args[1].substringAfter("--stocks=").split(",").map { it.trim() }
                } else {
                    null // BenzingaClient will handle fallback to config
                }
                
                ParsedArguments(AppMode.STREAM, stocks)
            }
            else -> ParsedArguments(AppMode.STANDARD, null)
        }
    }
}

data class ParsedArguments(
    val mode: AppMode,
    val stocks: List<String>?
)

enum class AppMode {
    STANDARD, STREAM
}
```

### Enhanced BenzingaClient Interface

The BenzingaClient becomes the configuration boundary - it handles all config logic internally:

```kotlin
interface BenzingaClient {
    /**
     * Connect using default focus stocks from config
     */
    suspend fun connect(): Result<Unit>
    
    /**
     * Connect with optional stock override
     * @param stocks Optional stock list - if null/empty, uses config.focusStocks
     */
    suspend fun connect(stocks: List<String>?): Result<Unit>
    
    // ... rest of interface remains the same
}

class BenzingaClientImpl(
    private val httpClient: HttpClient,
    private val config: BenzingaConfig
) : BenzingaClient {
    
    override suspend fun connect(stocks: List<String>?): Result<Unit> {
        // Handle stock selection with config fallback
        val focusStocks = stocks?.takeIf { it.isNotEmpty() } ?: config.focusStocks
        
        // Validate configuration internally
        if (config.apiKey.isBlank()) {
            return Result.failure(ConfigurationException("API key is required"))
        }
        
        if (focusStocks.isEmpty()) {
            logger.warn { "No focus stocks specified, using default" }
            focusStocks = listOf("AAPL", "TSLA", "NVDA") // sensible default
        }
        
        // Use stream configuration
        if (!config.streams.earnings.enabled) {
            logger.warn { "Earnings stream is disabled in configuration" }
            return Result.failure(ConfigurationException("No streams enabled"))
        }
        
        // Connect using config settings...
        return connectToStreams(focusStocks)
    }
    
    private suspend fun connectToStreams(stocks: List<String>): Result<Unit> {
        // Implementation uses config.connection settings, stream URLs, etc.
        // All configuration logic is encapsulated here
    }
}
```

## Components and Interfaces

### Core Interfaces

```kotlin
// Main Benzinga client interface
interface BenzingaClient {
    suspend fun start(): Result<Unit>
    suspend fun stop(): Result<Unit>
    
    /**
     * Subscribe to real-time news messages
     * @return Flow of NewsMessage objects
     */
    fun subscribeToNews(): Flow<NewsMessage>
    
    /**
     * Subscribe to real-time earnings messages
     * @return Flow of EarningsMessage objects
     */
    fun subscribeToEarnings(): Flow<EarningsMessage>
    
    /**
     * Subscribe to real-time analyst insights messages
     * @return Flow of AnalystInsightsMessage objects
     */
    fun subscribeToAnalystInsights(): Flow<AnalystInsightsMessage>
    
    /**
     * Fetch earnings calendar data for pre-computation
     * @param symbols List of stock symbols
     * @param dateFrom Start date for calendar events
     * @return Result containing list of calendar events
     */
    suspend fun fetchEarningsCalendar(
        symbols: List<String>, 
        dateFrom: LocalDate
    ): Result<List<CalendarEvent>>
    
    fun getHealthStatus(): HealthStatus
    fun getMetrics(): ClientMetrics
}

// Data processing interfaces
interface MessageParser {
    suspend fun parse(rawMessage: String): Result<ParsedMessage>
    fun getSupportedMessageTypes(): Set<MessageType>
}

interface DataValidator {
    suspend fun validate(message: ParsedMessage): Result<ValidatedMessage>
    fun getValidationRules(): Map<MessageType, ValidationRule>
}

interface EventClassifier {
    suspend fun classify(message: ValidatedMessage): Result<ClassifiedEvent>
    fun updateClassificationRules(rules: ClassificationRules): Result<Unit>
}

// Event publishing interface
interface EventPublisher {
    suspend fun publish(event: ClassifiedEvent): Result<Unit>
    suspend fun publishBatch(events: List<ClassifiedEvent>): Result<Unit>
    fun getPublishingMetrics(): PublishingMetrics
}
```

### Data Models

```kotlin
// Benzinga-specific message types
data class NewsMessage(
    val id: String,
    val symbol: String,
    val headline: String,
    val content: String,
    val publishedAt: Instant,
    val source: String,
    val url: String?,
    val sentiment: String?,
    val tags: List<String> = emptyList()
)

data class EarningsMessage(
    val id: String,
    val symbol: String,
    val reportDate: LocalDate,
    val fiscalQuarter: String,
    val fiscalYear: String,
    val epsActual: BigDecimal?,
    val epsEstimate: BigDecimal?,
    val revenueActual: BigDecimal?,
    val revenueEstimate: BigDecimal?,
    val guidance: String?,
    val timestamp: Instant
)

data class AnalystInsightsMessage(
    val id: String,
    val symbol: String,
    val analystFirm: String,
    val analystName: String?,
    val rating: String, // BUY, SELL, HOLD, etc.
    val priceTarget: BigDecimal?,
    val previousRating: String?,
    val previousPriceTarget: BigDecimal?,
    val publishedAt: Instant,
    val summary: String?
)

data class CalendarEvent(
    val symbol: String,
    val eventType: String, // EARNINGS, FDA_APPROVAL, etc.
    val eventDate: LocalDate,
    val eventTime: LocalTime?,
    val description: String,
    val importance: String, // HIGH, MEDIUM, LOW
    val estimatedEps: BigDecimal?,
    val estimatedRevenue: BigDecimal?
)

// Configuration data structures
data class BenzingaClientConfig(
    val apiKey: String,
    val webSocketUrl: String,
    val focusStocks: List<String>,
    val streamConfigs: Map<StreamType, StreamConfig>,
    val kafkaConfig: KafkaConfig,
    val healthConfig: HealthConfig,
    val retryConfig: RetryConfig
)

data class StreamConfig(
    val enabled: Boolean,
    val bufferSize: Int,
    val processingTimeout: Duration,
    val reconnectDelay: Duration
)

// Metrics and monitoring
data class ClientMetrics(
    val messagesReceived: Long,
    val messagesProcessed: Long,
    val messagesPublished: Long,
    val processingLatency: LatencyMetrics,
    val publishingLatency: LatencyMetrics,
    val errorCounts: Map<ErrorType, Long>,
    val connectionStatus: ConnectionStatus
)

data class HealthStatus(
    val status: Status, // HEALTHY, DEGRADED, UNHEALTHY
    val lastUpdated: Instant,
    val details: Map<String, Any>,
    val uptime: Duration
)
```

### WebSocket Manager Implementation

```kotlin
class WebSocketManager(
    private val config: BenzingaClientConfig,
    private val messageParser: MessageParser,
    private val circuitBreaker: CircuitBreaker,
    private val metricsCollector: MetricsCollector
) {
    private val connections = mutableMapOf<StreamType, WebSocketConnection>()
    private val reconnectionJobs = mutableMapOf<StreamType, Job>()
    
    suspend fun connect(): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            config.streamConfigs.forEach { (streamType, streamConfig) ->
                if (streamConfig.enabled) {
                    connectStream(streamType, streamConfig)
                }
            }
            Result.success(Unit)
        } catch (e: Exception) {
            logger.error("Failed to connect to Benzinga API", e)
            Result.failure(e)
        }
    }
    
    private suspend fun connectStream(streamType: StreamType, config: StreamConfig) {
        val connection = createWebSocketConnection(streamType, config)
        connections[streamType] = connection
        
        connection.onMessage { message ->
            processMessage(streamType, message)
        }
        
        connection.onError { error ->
            handleConnectionError(streamType, error)
        }
        
        connection.onClose { code, reason ->
            handleConnectionClose(streamType, code, reason)
        }
    }
    
    private suspend fun processMessage(streamType: StreamType, rawMessage: String) {
        val startTime = System.nanoTime()
        
        try {
            val parseResult = messageParser.parse(rawMessage)
            if (parseResult.isSuccess) {
                val parsedMessage = parseResult.getOrThrow()
                // Continue processing pipeline...
                
                val processingTime = Duration.ofNanos(System.nanoTime() - startTime)
                metricsCollector.recordProcessingLatency(streamType, processingTime)
            } else {
                logger.warn("Failed to parse message from $streamType: ${parseResult.exceptionOrNull()}")
                metricsCollector.incrementErrorCount(ErrorType.PARSING_ERROR)
            }
        } catch (e: Exception) {
            logger.error("Error processing message from $streamType", e)
            metricsCollector.incrementErrorCount(ErrorType.PROCESSING_ERROR)
        }
    }
}
```

### Event Classification System

```kotlin
class EventClassifier(
    private val classificationRules: ClassificationRules,
    private val focusStocks: Set<String>
) {
    suspend fun classify(message: ValidatedMessage): Result<ClassifiedEvent> {
        return try {
            val eventType = determineEventType(message)
            val priority = calculatePriority(message, eventType)
            val confidence = calculateConfidence(message, eventType)
            
            val classifiedEvent = ClassifiedEvent(
                validatedMessage = message,
                eventType = eventType,
                priority = priority,
                confidence = confidence,
                metadata = extractMetadata(message)
            )
            
            Result.success(classifiedEvent)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    private fun determineEventType(message: ValidatedMessage): EventType {
        return when (message.parsedMessage.messageType) {
            MessageType.NEWS -> classifyNewsEvent(message)
            MessageType.EARNINGS -> EventType.EARNINGS_REPORT
            MessageType.ANALYST_INSIGHT -> EventType.ANALYST_RECOMMENDATION
            else -> EventType.GENERAL_MARKET_DATA
        }
    }
    
    private fun calculatePriority(message: ValidatedMessage, eventType: EventType): Priority {
        val symbol = message.parsedMessage.symbol
        
        // Focus stocks get higher priority
        val isFocusStock = symbol?.let { focusStocks.contains(it) } ?: false
        
        return when {
            isFocusStock && eventType.isHighImpact() -> Priority.HIGH
            isFocusStock -> Priority.MEDIUM
            eventType.isHighImpact() -> Priority.MEDIUM
            else -> Priority.LOW
        }
    }
    
    private fun calculateConfidence(message: ValidatedMessage, eventType: EventType): Double {
        // Confidence based on data completeness and source reliability
        val dataCompleteness = calculateDataCompleteness(message)
        val sourceReliability = getSourceReliability(message.parsedMessage.source)
        val eventTypeConfidence = getEventTypeConfidence(eventType)
        
        return (dataCompleteness * 0.4 + sourceReliability * 0.4 + eventTypeConfidence * 0.2)
            .coerceIn(0.0, 1.0)
    }
}
```

### Kafka Event Publisher

```kotlin
class KafkaEventPublisher(
    private val kafkaProducer: KafkaProducer<String, String>,
    private val config: KafkaConfig,
    private val metricsCollector: MetricsCollector
) : EventPublisher {
    
    override suspend fun publish(event: ClassifiedEvent): Result<Unit> = withContext(Dispatchers.IO) {
        val startTime = System.nanoTime()
        
        try {
            val topic = selectTopic(event.priority)
            val key = event.validatedMessage.parsedMessage.symbol ?: "general"
            val value = serializeEvent(event)
            
            val record = ProducerRecord(topic, key, value)
            
            val future = kafkaProducer.send(record) { metadata, exception ->
                val publishingTime = Duration.ofNanos(System.nanoTime() - startTime)
                
                if (exception == null) {
                    metricsCollector.recordPublishingLatency(publishingTime)
                    metricsCollector.incrementPublishedCount()
                } else {
                    logger.error("Failed to publish event to Kafka", exception)
                    metricsCollector.incrementErrorCount(ErrorType.PUBLISHING_ERROR)
                }
            }
            
            // Wait for acknowledgment with timeout
            future.get(config.publishTimeout.toMillis(), TimeUnit.MILLISECONDS)
            Result.success(Unit)
            
        } catch (e: Exception) {
            logger.error("Error publishing event to Kafka", e)
            metricsCollector.incrementErrorCount(ErrorType.PUBLISHING_ERROR)
            Result.failure(e)
        }
    }
    
    private fun selectTopic(priority: Priority): String {
        return when (priority) {
            Priority.HIGH -> config.highPriorityTopic
            Priority.MEDIUM -> config.mediumPriorityTopic
            Priority.LOW -> config.lowPriorityTopic
        }
    }
    
    private fun serializeEvent(event: ClassifiedEvent): String {
        return Json.encodeToString(event)
    }
}
```

### Health Monitoring System

```kotlin
class HealthMonitor(
    private val webSocketManager: WebSocketManager,
    private val eventPublisher: EventPublisher,
    private val metricsCollector: MetricsCollector,
    private val config: HealthConfig
) {
    private var lastHealthCheck = Instant.now()
    private var consecutiveFailures = 0
    
    suspend fun performHealthCheck(): HealthStatus {
        val checks = listOf(
            checkWebSocketConnections(),
            checkEventPublishing(),
            checkProcessingLatency(),
            checkMemoryUsage()
        )
        
        val overallStatus = determineOverallStatus(checks)
        val details = checks.associate { it.name to it.details }
        
        return HealthStatus(
            status = overallStatus,
            lastUpdated = Instant.now(),
            details = details,
            uptime = Duration.between(startTime, Instant.now())
        )
    }
    
    private suspend fun checkWebSocketConnections(): HealthCheck {
        val connectionStatuses = webSocketManager.getConnectionStatuses()
        val healthyConnections = connectionStatuses.count { it.value.isHealthy() }
        val totalConnections = connectionStatuses.size
        
        return HealthCheck(
            name = "websocket_connections",
            status = if (healthyConnections >= totalConnections * 0.8) Status.HEALTHY else Status.DEGRADED,
            details = mapOf(
                "healthy_connections" to healthyConnections,
                "total_connections" to totalConnections,
                "connection_details" to connectionStatuses
            )
        )
    }
    
    private suspend fun checkProcessingLatency(): HealthCheck {
        val metrics = metricsCollector.getLatencyMetrics()
        val p95Latency = metrics.processingLatency.p95
        
        return HealthCheck(
            name = "processing_latency",
            status = when {
                p95Latency < Duration.ofMillis(30) -> Status.HEALTHY
                p95Latency < Duration.ofMillis(50) -> Status.DEGRADED
                else -> Status.UNHEALTHY
            },
            details = mapOf(
                "p50_latency_ms" to metrics.processingLatency.p50.toMillis(),
                "p95_latency_ms" to p95Latency.toMillis(),
                "p99_latency_ms" to metrics.processingLatency.p99.toMillis()
            )
        )
    }
}
```

## Daily Automated Earnings Launcher

### Overview

The Daily Automated Earnings Launcher is a scheduling component that automates the daily earnings monitoring workflow. It operates on PST timezone, automatically fetches the day's earnings schedule, and manages the Terminal streamer lifecycle from pre-market to post-market hours.

### Architecture

```mermaid
graph TB
    subgraph "Daily Earnings Launcher"
        A[DailyEarnings Main] --> B[PST Time Calculator]
        A --> C[Earnings Scheduler]
        C --> D[Stock Fetcher]
        C --> E[Process Manager]
        C --> F[Log Manager]
        
        D --> G[BenzingaClient.getStocksScheduledForEarnings]
        E --> H[Gradle Process Executor]
        F --> I[Daily Log Files]
    end
    
    subgraph "External Dependencies"
        G --> J[Benzinga API]
        H --> K[Terminal Streamer Process]
        I --> L[daily-earnings-data/earnings_YYYY-MM-DD.log]
    end
    
    subgraph "Timing Control"
        M[Pre-market Timer] --> C
        N[Post-market Timer] --> E
        O[PST Timezone Handler] --> M
        O --> N
    end
```

### Component Design

#### DailyEarnings Main Class

```kotlin
@Component
class DailyEarnings : KoinComponent {
    private val benzingaClient: BenzingaClient by inject()
    private val config: BenzingaConfig by inject()
    private val logger = KotlinLogging.logger {}
    
    private val pstZone = ZoneId.of("America/Los_Angeles")
    private var streamingProcess: Process? = null
    private var schedulerJob: Job? = null
    
    companion object {
        private val PRE_MARKET_START = LocalTime.of(4, 0) // 4:00 AM PST
        private val POST_MARKET_END = LocalTime.of(20, 0) // 8:00 PM PST
        private val LAUNCH_OFFSET = Duration.ofMinutes(5) // Start 5 mins before pre-market
        private val SHUTDOWN_OFFSET = Duration.ofMinutes(10) // Stop 10 mins after post-market
    }
    
    suspend fun start() {
        logger.info { "🚀 Starting Daily Earnings Launcher" }
        
        schedulerJob = CoroutineScope(Dispatchers.Default).launch {
            while (isActive) {
                try {
                    val currentTime = ZonedDateTime.now(pstZone)
                    val nextLaunchTime = calculateNextLaunchTime(currentTime)
                    
                    logger.info { "⏰ Next earnings monitoring scheduled for: $nextLaunchTime PST" }
                    
                    // Wait until launch time
                    delay(Duration.between(currentTime, nextLaunchTime).toMillis())
                    
                    // Execute daily earnings monitoring
                    executeDailyEarningsMonitoring(nextLaunchTime.toLocalDate())
                    
                } catch (e: Exception) {
                    logger.error(e) { "❌ Error in daily earnings scheduler" }
                    delay(Duration.ofMinutes(5).toMillis()) // Wait before retry
                }
            }
        }
    }
    
    suspend fun stop() {
        logger.info { "🛑 Stopping Daily Earnings Launcher" }
        schedulerJob?.cancel()
        stopStreamingProcess()
    }
    
    private fun calculateNextLaunchTime(currentTime: ZonedDateTime): ZonedDateTime {
        val launchTime = PRE_MARKET_START.minus(LAUNCH_OFFSET) // 3:55 AM PST
        val todayLaunch = currentTime.toLocalDate().atTime(launchTime).atZone(pstZone)
        
        return if (currentTime.isBefore(todayLaunch)) {
            todayLaunch
        } else {
            todayLaunch.plusDays(1)
        }
    }
}
```

#### Earnings Stock Fetcher

```kotlin
class EarningsStockFetcher(
    private val benzingaClient: BenzingaClient,
    private val logger: KLogger
) {
    suspend fun fetchTodaysEarningsStocks(date: LocalDate): Result<List<String>> {
        return try {
            logger.info { "📊 Fetching earnings stocks for $date" }
            
            val calendarResult = benzingaClient.fetchEarningsCalendar(
                symbols = emptyList(), // Fetch all stocks
                dateFrom = date
            )
            
            if (calendarResult.isSuccess) {
                val events = calendarResult.getOrThrow()
                val todaysStocks = events
                    .filter { it.eventDate == date }
                    .map { it.symbol }
                    .distinct()
                    .sorted()
                
                logger.info { "✅ Found ${todaysStocks.size} stocks with earnings today: ${todaysStocks.joinToString()}" }
                Result.success(todaysStocks)
            } else {
                val error = calendarResult.exceptionOrNull()
                logger.error(error) { "❌ Failed to fetch earnings calendar" }
                Result.failure(error ?: Exception("Unknown error fetching earnings calendar"))
            }
        } catch (e: Exception) {
            logger.error(e) { "❌ Exception while fetching earnings stocks" }
            Result.failure(e)
        }
    }
}
```

#### Process Manager

```kotlin
class StreamingProcessManager(
    private val config: BenzingaConfig,
    private val logger: KLogger
) {
    private var currentProcess: Process? = null
    private val processBuilder = ProcessBuilder()
    
    suspend fun startStreaming(
        earningsStocks: List<String>,
        logFile: File
    ): Result<Process> = withContext(Dispatchers.IO) {
        try {
            // Prepare command arguments
            val stocksArg = if (earningsStocks.isNotEmpty()) {
                "--stocks=${earningsStocks.joinToString(",")}"
            } else {
                null
            }
            
            val command = mutableListOf("./gradlew", "run", "--args=stream")
            stocksArg?.let { command.add(it) }
            
            // Set up process builder
            processBuilder.command(command)
            processBuilder.directory(File(".")) // benzinga-client directory
            processBuilder.environment()["BENZINGA_API_KEY"] = config.apiKey
            
            // Redirect output to daily log file
            processBuilder.redirectOutput(ProcessBuilder.Redirect.appendTo(logFile))
            processBuilder.redirectError(ProcessBuilder.Redirect.appendTo(logFile))
            
            logger.info { "🚀 Starting streaming process: ${command.joinToString(" ")}" }
            logger.info { "📝 Logging to: ${logFile.absolutePath}" }
            
            val process = processBuilder.start()
            currentProcess = process
            
            // Monitor process health
            CoroutineScope(Dispatchers.IO).launch {
                val exitCode = process.waitFor()
                if (exitCode != 0) {
                    logger.error { "❌ Streaming process exited with code: $exitCode" }
                } else {
                    logger.info { "✅ Streaming process completed successfully" }
                }
            }
            
            Result.success(process)
            
        } catch (e: Exception) {
            logger.error(e) { "❌ Failed to start streaming process" }
            Result.failure(e)
        }
    }
    
    suspend fun stopStreaming(): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            currentProcess?.let { process ->
                logger.info { "🛑 Stopping streaming process..." }
                
                // Graceful shutdown
                process.destroy()
                
                // Wait for graceful shutdown, then force kill if needed
                val terminated = process.waitFor(30, TimeUnit.SECONDS)
                if (!terminated) {
                    logger.warn { "⚠️ Process didn't terminate gracefully, force killing..." }
                    process.destroyForcibly()
                    process.waitFor(10, TimeUnit.SECONDS)
                }
                
                logger.info { "✅ Streaming process stopped" }
                currentProcess = null
            }
            
            Result.success(Unit)
        } catch (e: Exception) {
            logger.error(e) { "❌ Error stopping streaming process" }
            Result.failure(e)
        }
    }
}
```

#### Daily Log Manager

```kotlin
class DailyLogManager {
    companion object {
        private const val LOG_DIRECTORY = "daily-earnings-data"
        private const val LOG_FILE_PREFIX = "earnings_"
        private const val LOG_FILE_EXTENSION = ".log"
    }
    
    fun createDailyLogFile(date: LocalDate): File {
        val logDir = File(LOG_DIRECTORY)
        if (!logDir.exists()) {
            logDir.mkdirs()
        }
        
        val fileName = "$LOG_FILE_PREFIX${date}$LOG_FILE_EXTENSION"
        return File(logDir, fileName)
    }
    
    fun logEvent(logFile: File, message: String) {
        val timestamp = ZonedDateTime.now(ZoneId.of("America/Los_Angeles"))
            .format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss PST"))
        
        val logEntry = "[$timestamp] $message\n"
        
        try {
            logFile.appendText(logEntry)
        } catch (e: Exception) {
            // Fallback to console if file logging fails
            println("LOG ERROR: $e")
            println(logEntry)
        }
    }
}
```

#### Complete Daily Execution Flow

```kotlin
private suspend fun executeDailyEarningsMonitoring(date: LocalDate) {
    val logManager = DailyLogManager()
    val logFile = logManager.createDailyLogFile(date)
    val stockFetcher = EarningsStockFetcher(benzingaClient, logger)
    val processManager = StreamingProcessManager(config, logger)
    
    logManager.logEvent(logFile, "🚀 Starting daily earnings monitoring for $date")
    logger.info { "🚀 Starting daily earnings monitoring for $date" }
    
    try {
        // Step 1: Fetch today's earnings stocks
        val earningsResult = stockFetcher.fetchTodaysEarningsStocks(date)
        val earningsStocks = if (earningsResult.isSuccess) {
            earningsResult.getOrThrow()
        } else {
            logManager.logEvent(logFile, "⚠️ Failed to fetch earnings stocks, using config defaults")
            logger.warn { "Failed to fetch earnings stocks, using config defaults" }
            config.focusStocks
        }
        
        logManager.logEvent(logFile, "📊 Monitoring stocks: ${earningsStocks.joinToString()}")
        
        // Step 2: Start streaming process
        val processResult = processManager.startStreaming(earningsStocks, logFile)
        if (processResult.isFailure) {
            logManager.logEvent(logFile, "❌ Failed to start streaming process")
            logger.error { "Failed to start streaming process" }
            return
        }
        
        logManager.logEvent(logFile, "✅ Streaming process started successfully")
        
        // Step 3: Schedule shutdown
        val shutdownTime = calculateShutdownTime(date)
        val currentTime = ZonedDateTime.now(pstZone)
        val delayUntilShutdown = Duration.between(currentTime, shutdownTime)
        
        logger.info { "⏰ Streaming will stop at: $shutdownTime PST" }
        logManager.logEvent(logFile, "⏰ Scheduled shutdown at: $shutdownTime PST")
        
        // Wait until shutdown time
        delay(delayUntilShutdown.toMillis())
        
        // Step 4: Stop streaming
        processManager.stopStreaming()
        logManager.logEvent(logFile, "🛑 Daily earnings monitoring completed")
        logger.info { "✅ Daily earnings monitoring completed for $date" }
        
    } catch (e: Exception) {
        val errorMsg = "❌ Error during daily earnings monitoring: ${e.message}"
        logManager.logEvent(logFile, errorMsg)
        logger.error(e) { errorMsg }
        
        // Ensure process is stopped on error
        processManager.stopStreaming()
    }
}

private fun calculateShutdownTime(date: LocalDate): ZonedDateTime {
    val shutdownTime = POST_MARKET_END.plus(SHUTDOWN_OFFSET) // 8:10 PM PST
    return date.atTime(shutdownTime).atZone(pstZone)
}
```

### Integration with Existing System

The Daily Earnings Launcher integrates seamlessly with the existing benzinga-client architecture:

1. **Dependency Injection**: Uses the same Koin DI container and BenzingaConfig
2. **BenzingaClient**: Leverages existing `getStocksScheduledForEarnings` method
3. **Terminal Streamer**: Launches the existing streaming infrastructure via gradle
4. **Configuration**: Respects existing configuration while allowing stock overrides
5. **Logging**: Maintains separate daily logs while using existing logging framework

### Error Handling Strategy

```kotlin
class DailyEarningsErrorHandler(private val logger: KLogger) {
    
    suspend fun handleEarningsApiFailed(fallbackStocks: List<String>): List<String> {
        logger.warn { "⚠️ Earnings API failed, using fallback stocks: ${fallbackStocks.joinToString()}" }
        return fallbackStocks
    }
    
    suspend fun handleProcessStartFailed(retryCount: Int): Boolean {
        return if (retryCount < 1) {
            logger.warn { "⚠️ Process start failed, retrying..." }
            delay(Duration.ofSeconds(30).toMillis())
            true // Retry
        } else {
            logger.error { "❌ Process start failed after retry, giving up" }
            false // Don't retry
        }
    }
    
    suspend fun handleUnexpectedError(error: Exception, logFile: File) {
        val errorMsg = "❌ Unexpected error in daily launcher: ${error.message}"
        logger.error(error) { errorMsg }
        
        try {
            DailyLogManager().logEvent(logFile, errorMsg)
        } catch (logError: Exception) {
            logger.error(logError) { "Failed to log error to file" }
        }
    }
}
```

### Configuration Extensions

The daily launcher uses existing configuration with these additions:

```yaml
# benzinga-config.yaml additions
dailyLauncher:
  enabled: true
  timezone: "America/Los_Angeles"
  preMarketStart: "04:00"
  postMarketEnd: "20:00"
  launchOffsetMinutes: 5
  shutdownOffsetMinutes: 10
  logDirectory: "daily-earnings-data"
  maxRetries: 1
  fallbackStocks: ["AAPL", "TSLA", "NVDA", "MSFT", "GOOGL"]
```

### macOS System-Level Automation

For true hands-off automation on macOS, the system provides several scheduling options:

#### Option 1: launchd (Recommended)

Create a Launch Agent that automatically starts the daily launcher:

```xml
<!-- ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist -->
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.benzinga.dailyearnings</string>
    
    <key>ProgramArguments</key>
    <array>
        <string>/usr/bin/java</string>
        <string>-jar</string>
        <string>/path/to/benzinga-client/build/libs/benzinga-client.jar</string>
        <string>daily-launcher</string>
    </array>
    
    <key>WorkingDirectory</key>
    <string>/path/to/benzinga-client</string>
    
    <key>EnvironmentVariables</key>
    <dict>
        <key>BENZINGA_API_KEY</key>
        <string>bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5</string>
    </dict>
    
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>3</integer>
        <key>Minute</key>
        <integer>50</integer>
    </dict>
    
    <key>RunAtLoad</key>
    <true/>
    
    <key>KeepAlive</key>
    <false/>
    
    <key>StandardOutPath</key>
    <string>/path/to/benzinga-client/logs/daily-launcher.log</string>
    
    <key>StandardErrorPath</key>
    <string>/path/to/benzinga-client/logs/daily-launcher-error.log</string>
</dict>
</plist>
```

#### Option 2: Shell Script with cron

Create a wrapper script and schedule it with cron:

```bash
#!/bin/bash
# daily-earnings-launcher.sh

export BENZINGA_API_KEY="bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5"
cd /path/to/benzinga-client

# Check if already running
if pgrep -f "daily-launcher" > /dev/null; then
    echo "Daily launcher already running"
    exit 0
fi

# Start the daily launcher
./gradlew run --args="daily-launcher" >> logs/daily-launcher.log 2>&1 &

echo "Daily earnings launcher started at $(date)"
```

```bash
# Add to crontab (crontab -e)
# Start daily launcher at 3:50 AM PST every day
50 3 * * * /path/to/benzinga-client/daily-earnings-launcher.sh
```

#### Enhanced DailyEarnings Class for System Integration

```kotlin
@Component
class DailyEarnings : KoinComponent {
    // ... existing code ...
    
    companion object {
        @JvmStatic
        fun main(args: Array<String>) {
            // Support for system-level launching
            startKoin { modules(benzingaModule) }
            
            val dailyEarnings = DailyEarnings()
            
            // Handle different launch modes
            when (args.getOrNull(0)) {
                "daemon" -> runDaemonMode(dailyEarnings)
                "once" -> runOnceMode(dailyEarnings)
                else -> runInteractiveMode(dailyEarnings)
            }
        }
        
        private fun runDaemonMode(launcher: DailyEarnings) {
            // Run as background daemon - keeps running and schedules daily
            runBlocking {
                launcher.start()
                
                // Keep alive until interrupted
                try {
                    while (true) {
                        delay(Duration.ofHours(1).toMillis())
                    }
                } catch (e: InterruptedException) {
                    launcher.stop()
                }
            }
        }
        
        private fun runOnceMode(launcher: DailyEarnings) {
            // Run once for today only - good for system schedulers
            runBlocking {
                val today = LocalDate.now(ZoneId.of("America/Los_Angeles"))
                launcher.executeDailyEarningsMonitoring(today)
            }
        }
        
        private fun runInteractiveMode(launcher: DailyEarnings) {
            // Interactive mode with user control
            println("🚀 Daily Earnings Launcher")
            println("1. Start daemon mode (continuous scheduling)")
            println("2. Run once for today")
            println("3. Exit")
            
            when (readLine()) {
                "1" -> runDaemonMode(launcher)
                "2" -> runOnceMode(launcher)
                else -> println("Goodbye!")
            }
        }
    }
}
```

#### Daily Launcher Wrapper Script

```bash
#!/bin/bash
# scripts/daily-launcher-wrapper.sh

# Get current date for log file naming
CURRENT_DATE=$(date +%Y-%m-%d)
LOG_DIR="daily-earnings-data"

# Ensure log directory exists
mkdir -p "$LOG_DIR"

# Define log files with date
LAUNCHER_LOG="$LOG_DIR/launcher_${CURRENT_DATE}.log"
LAUNCHER_ERROR_LOG="$LOG_DIR/launcher_${CURRENT_DATE}_error.log"

# Log start time
echo "[$(date '+%Y-%m-%d %H:%M:%S PST')] 🚀 Starting daily launcher wrapper" >> "$LAUNCHER_LOG"

# Execute the daily launcher with proper logging
./gradlew run --args="daily-launcher once" >> "$LAUNCHER_LOG" 2>> "$LAUNCHER_ERROR_LOG"

# Log completion
echo "[$(date '+%Y-%m-%d %H:%M:%S PST')] ✅ Daily launcher wrapper completed" >> "$LAUNCHER_LOG"
```

#### Setup Scripts for macOS Automation

```bash
#!/bin/bash
# setup-macos-automation.sh

echo "🔧 Setting up macOS automation for Daily Earnings Launcher"

# Build the application
echo "📦 Building application..."
./gradlew build

# Create directories
mkdir -p daily-earnings-data
mkdir -p scripts

# Get current directory
CURRENT_DIR=$(pwd)

# Create wrapper script
echo "📝 Creating wrapper script..."
cat > scripts/daily-launcher-wrapper.sh << 'EOF'
#!/bin/bash
# Daily launcher wrapper script with date-specific logging

# Get current date for log file naming
CURRENT_DATE=$(date +%Y-%m-%d)
LOG_DIR="daily-earnings-data"

# Ensure log directory exists
mkdir -p "$LOG_DIR"

# Define log files with date
LAUNCHER_LOG="$LOG_DIR/launcher_${CURRENT_DATE}.log"
LAUNCHER_ERROR_LOG="$LOG_DIR/launcher_${CURRENT_DATE}_error.log"

# Log start time
echo "[$(date '+%Y-%m-%d %H:%M:%S PST')] 🚀 Starting daily launcher wrapper" >> "$LAUNCHER_LOG"

# Execute the daily launcher with proper logging
./gradlew run --args="daily-launcher once" >> "$LAUNCHER_LOG" 2>> "$LAUNCHER_ERROR_LOG"

# Log completion
echo "[$(date '+%Y-%m-%d %H:%M:%S PST')] ✅ Daily launcher wrapper completed" >> "$LAUNCHER_LOG"
EOF

# Make wrapper script executable
chmod +x scripts/daily-launcher-wrapper.sh

# Create launchd plist
echo "📝 Creating Launch Agent..."
cat > ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.benzinga.dailyearnings</string>
    
    <key>ProgramArguments</key>
    <array>
        <string>$CURRENT_DIR/scripts/daily-launcher-wrapper.sh</string>
    </array>
    
    <key>WorkingDirectory</key>
    <string>$CURRENT_DIR</string>
    
    <key>EnvironmentVariables</key>
    <dict>
        <key>BENZINGA_API_KEY</key>
        <string>bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5</string>
    </dict>
    
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>3</integer>
        <key>Minute</key>
        <integer>50</integer>
    </dict>
</dict>
</plist>
EOF

# Load the launch agent
echo "🚀 Loading Launch Agent..."
launchctl load ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist

echo "✅ Setup complete!"
echo "📅 Daily earnings launcher will start automatically at 3:50 AM PST"
echo "📝 Daily logs will be written to: $CURRENT_DIR/daily-earnings-data/"
echo "📝 Log files will be named: launcher_YYYY-MM-DD.log and earnings_YYYY-MM-DD.log"
echo ""
echo "To check status: launchctl list | grep benzinga"
echo "To unload: launchctl unload ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist"
```

#### Monitoring and Control Scripts

```bash
#!/bin/bash
# control-daily-launcher.sh

case "$1" in
    "status")
        if launchctl list | grep -q "com.benzinga.dailyearnings"; then
            echo "✅ Daily launcher is scheduled and active"
            echo "📊 Recent activity:"
            tail -10 logs/daily-launcher.log 2>/dev/null || echo "No logs yet"
        else
            echo "❌ Daily launcher is not scheduled"
        fi
        ;;
    "start")
        launchctl load ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist
        echo "✅ Daily launcher scheduled"
        ;;
    "stop")
        launchctl unload ~/Library/LaunchAgents/com.benzinga.dailyearnings.plist
        echo "🛑 Daily launcher stopped"
        ;;
    "logs")
        echo "📝 Recent launcher logs:"
        CURRENT_DATE=$(date +%Y-%m-%d)
        tail -20 "daily-earnings-data/launcher_${CURRENT_DATE}.log" 2>/dev/null || echo "No logs found for today"
        ;;
    "test")
        echo "🧪 Running test execution..."
        ./gradlew run --args="daily-launcher once"
        ;;
    *)
        echo "Usage: $0 {status|start|stop|logs|test}"
        echo ""
        echo "  status  - Check if daily launcher is scheduled"
        echo "  start   - Schedule daily launcher"
        echo "  stop    - Stop daily launcher scheduling"
        echo "  logs    - Show recent logs"
        echo "  test    - Run a test execution"
        ;;
esac
```

This enhanced design provides:

1. **Automatic Startup**: launchd starts the launcher at 3:50 AM PST daily
2. **System Integration**: Works with macOS system services
3. **Flexible Modes**: Daemon mode for continuous scheduling, or once mode for system schedulers
4. **Easy Setup**: Scripts to configure macOS automation
5. **Monitoring**: Control scripts to check status and view logs
6. **Reliability**: System-level scheduling ensures it runs even if you're not logged in

## Error Handling

### Circuit Breaker Implementation

```kotlin
class CircuitBreaker(
    private val failureThreshold: Int = 5,
    private val recoveryTimeout: Duration = Duration.ofMinutes(1),
    private val halfOpenMaxCalls: Int = 3
) {
    private var state: CircuitState = CircuitState.CLOSED
    private var failureCount: Int = 0
    private var lastFailureTime: Instant? = null
    private var halfOpenCalls: Int = 0
    
    suspend fun <T> execute(operation: suspend () -> T): Result<T> {
        return when (state) {
            CircuitState.CLOSED -> executeClosed(operation)
            CircuitState.OPEN -> executeOpen(operation)
            CircuitState.HALF_OPEN -> executeHalfOpen(operation)
        }
    }
    
    private suspend fun <T> executeClosed(operation: suspend () -> T): Result<T> {
        return try {
            val result = operation()
            onSuccess()
            Result.success(result)
        } catch (e: Exception) {
            onFailure()
            Result.failure(e)
        }
    }
    
    private fun onFailure() {
        failureCount++
        lastFailureTime = Instant.now()
        
        if (failureCount >= failureThreshold) {
            state = CircuitState.OPEN
            logger.warn("Circuit breaker opened after $failureCount failures")
        }
    }
    
    private fun onSuccess() {
        failureCount = 0
        if (state == CircuitState.HALF_OPEN) {
            state = CircuitState.CLOSED
            logger.info("Circuit breaker closed after successful recovery")
        }
    }
}
```

### Retry Strategy

```kotlin
class RetryHandler(
    private val maxRetries: Int = 3,
    private val baseDelay: Duration = Duration.ofSeconds(1),
    private val maxDelay: Duration = Duration.ofMinutes(1)
) {
    suspend fun <T> withRetry(operation: suspend () -> T): Result<T> {
        var lastException: Exception? = null
        
        repeat(maxRetries + 1) { attempt ->
            try {
                return Result.success(operation())
            } catch (e: Exception) {
                lastException = e
                
                if (attempt < maxRetries && isRetryable(e)) {
                    val delay = calculateDelay(attempt)
                    logger.warn("Operation failed (attempt ${attempt + 1}), retrying in ${delay.toMillis()}ms", e)
                    delay(delay.toMillis())
                } else {
                    break
                }
            }
        }
        
        return Result.failure(lastException ?: Exception("Unknown error"))
    }
    
    private fun calculateDelay(attempt: Int): Duration {
        val exponentialDelay = baseDelay.multipliedBy((1L shl attempt))
        return minOf(exponentialDelay, maxDelay)
    }
    
    private fun isRetryable(exception: Exception): Boolean {
        return when (exception) {
            is ConnectException, is SocketTimeoutException -> true
            is HttpException -> exception.code in 500..599
            else -> false
        }
    }
}
```

## Testing Strategy

### Unit Testing Approach

```kotlin
class MessageParserTest {
    private val messageParser = MessageParser()
    
    @Test
    fun `should parse valid news message`() = runTest {
        val rawMessage = """
            {
                "type": "news",
                "timestamp": "2024-01-15T10:30:00Z",
                "symbol": "AAPL",
                "headline": "Apple reports strong Q1 earnings",
                "content": "Apple Inc. reported..."
            }
        """.trimIndent()
        
        val result = messageParser.parse(rawMessage)
        
        assertThat(result.isSuccess).isTrue()
        val parsedMessage = result.getOrThrow()
        assertThat(parsedMessage.messageType).isEqualTo(MessageType.NEWS)
        assertThat(parsedMessage.symbol).isEqualTo("AAPL")
    }
    
    @Test
    fun `should handle malformed JSON gracefully`() = runTest {
        val malformedJson = "{ invalid json"
        
        val result = messageParser.parse(malformedJson)
        
        assertThat(result.isFailure).isTrue()
        assertThat(result.exceptionOrNull()).isInstanceOf<JsonParsingException>()
    }
}
```

### Integration Testing

```kotlin
class BenzingaClientIntegrationTest {
    private lateinit var testContainer: KafkaContainer
    private lateinit var client: BenzingaClient
    
    @BeforeEach
    fun setup() {
        testContainer = KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:latest"))
        testContainer.start()
        
        val config = BenzingaClientConfig(
            apiKey = System.getenv("BENZINGA_API_KEY"),
            webSocketUrl = "wss://api.benzinga.com/api/v1/stream",
            kafkaConfig = KafkaConfig(
                bootstrapServers = testContainer.bootstrapServers,
                // ... other config
            )
        )
        
        client = BenzingaClient(config)
    }
    
    @Test
    fun `should stream real data and publish to Kafka`() = runTest {
        val receivedEvents = mutableListOf<ClassifiedEvent>()
        val consumer = createKafkaConsumer()
        
        // Start consuming events
        launch {
            consumer.subscribe(listOf("high_priority_events"))
            while (isActive) {
                val records = consumer.poll(Duration.ofMillis(100))
                records.forEach { record ->
                    val event = Json.decodeFromString<ClassifiedEvent>(record.value())
                    receivedEvents.add(event)
                }
            }
        }
        
        // Start client and wait for events
        client.start()
        client.subscribe(listOf("AAPL", "GOOGL"))
        
        // Wait for at least one event
        withTimeout(30.seconds) {
            while (receivedEvents.isEmpty()) {
                delay(100)
            }
        }
        
        assertThat(receivedEvents).isNotEmpty()
        val firstEvent = receivedEvents.first()
        assertThat(firstEvent.eventType).isNotNull()
        assertThat(firstEvent.priority).isNotNull()
    }
}
```

## Performance Optimization

### Memory Management

```kotlin
class MemoryOptimizedMessageProcessor {
    private val objectPool = ObjectPool<ParsedMessage> { ParsedMessage.empty() }
    private val stringCache = ConcurrentHashMap<String, String>()
    
    suspend fun processMessage(rawMessage: String): Result<ParsedMessage> {
        val parsedMessage = objectPool.borrow()
        
        try {
            // Reuse parsed message object
            parsedMessage.reset()
            parseInto(rawMessage, parsedMessage)
            
            // Intern common strings to reduce memory usage
            parsedMessage.symbol = internString(parsedMessage.symbol)
            parsedMessage.source = internString(parsedMessage.source)
            
            return Result.success(parsedMessage.copy())
        } finally {
            objectPool.return(parsedMessage)
        }
    }
    
    private fun internString(str: String?): String? {
        return str?.let { stringCache.computeIfAbsent(it) { it } }
    }
}
```

### Coroutine Optimization

```kotlin
class OptimizedWebSocketManager {
    private val processingDispatcher = Dispatchers.IO.limitedParallelism(8)
    private val publishingDispatcher = Dispatchers.IO.limitedParallelism(4)
    
    private fun processMessage(streamType: StreamType, rawMessage: String) {
        // Use dedicated dispatcher for CPU-intensive parsing
        CoroutineScope(processingDispatcher).launch {
            val parsedMessage = messageParser.parse(rawMessage)
            
            if (parsedMessage.isSuccess) {
                // Use separate dispatcher for I/O-intensive publishing
                withContext(publishingDispatcher) {
                    eventPublisher.publish(parsedMessage.getOrThrow())
                }
            }
        }
    }
}
```

This design document provides a comprehensive blueprint for enhancing the Benzinga Client into a production-ready component that meets the performance, reliability, and integration requirements of the Stock Adaptors AI System.