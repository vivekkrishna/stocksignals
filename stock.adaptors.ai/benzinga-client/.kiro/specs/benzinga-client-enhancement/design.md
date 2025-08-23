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