# Design Document

## Overview

The Stock Adaptors AI System is a microservices-based implementation of the Stock Trading Assistant that transforms a monolithic architecture into a scalable, component-based system. The design prioritizes speed, reliability, and maintainability through independent services that communicate via well-defined interfaces.

**Key Design Principles:**
- **Component Isolation**: Each service is independently deployable and scalable
- **Dual-Path Processing**: Fast path (<1s) and comprehensive path (<6s) run in parallel
- **Event-Driven Architecture**: Components communicate through events and message queues
- **Progressive Enhancement**: Users receive immediate signals that improve over time

**Technology Stack:**
- **Backend Services**: Kotlin with Ktor framework for high-performance processing
- **Communication**: Apache Kafka for event streaming, WebSocket for real-time user communication
- **Storage**: Redis for caching, PostgreSQL for structured data, InfluxDB for time-series
- **Infrastructure**: Docker containers with Kubernetes orchestration

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Data Ingestion Layer"
        A[Benzinga Client] --> D[Data Ingestion Service]
        B[Alpha Vantage Client] --> D
        C[Financial Modeling Prep Client] --> D
    end
    
    subgraph "Event Processing"
        D --> E{Event Router}
        E --> KAFKA[Kafka Event Bus]
    end
    
    subgraph "Fast Path (<1s)"
        KAFKA -->|high_priority| F[Scenario Cache]
        F --> G[Instant Signal Generator]
        G --> H[WebSocket Gateway]
    end
    
    subgraph "Background Path (<6s)"
        KAFKA -->|background| J[Data Reconciliation Engine]
        J --> K[Event Stream Processor]
        K --> L[News Analysis Engine]
        K --> M[Technical Analysis Engine]
        L --> N[Recommendation Engine]
        M --> N
        N --> O[Enhanced Analysis]
        O --> H
    end
    
    subgraph "Pre-Processing"
        P[Earnings Calendar] --> Q[Scenario Pre-Computation]
        Q --> R[Redis Cache]
        R --> F
    end
    
    subgraph "Storage Layer"
        S[(InfluxDB - Time Series)]
        T[(PostgreSQL - Documents)]
        U[(Redis - Cache)]
    end
    
    subgraph "User Interface"
        H --> V[Live Stream UI]
        H --> W[Chat Interface]
        H --> X[Dashboard]
    end
    
    %% Storage connections
    N --> S
    N --> T
    F --> U
    
    %% Timing annotations
    F -.->|<100ms| G
    G -.->|<1s total| H
    N -.->|<6s total| O
```

### Component Communication Patterns

#### Event-Driven Communication
```mermaid
sequenceDiagram
    participant DIS as Data Ingestion Service
    participant ER as Event Router
    participant KAFKA as Kafka Event Bus
    participant ISG as Instant Signal Generator
    participant RE as Recommendation Engine
    participant WG as WebSocket Gateway
    participant USER as User

    Note over DIS,USER: Event-Driven Processing Flow

    DIS->>ER: Raw market data
    ER->>ER: Classify event type
    
    par Fast Path
        ER->>KAFKA: high_priority_event
        KAFKA->>ISG: Event notification
        ISG->>ISG: Generate instant signal
        ISG->>WG: Signal ready
        WG->>USER: Instant notification (1s)
    and Background Path
        ER->>KAFKA: background_event
        KAFKA->>RE: Event notification
        RE->>RE: Comprehensive analysis
        RE->>WG: Enhanced signal
        WG->>USER: Enhanced notification (6s)
    end
```

#### Service Discovery and Health Monitoring
```mermaid
graph LR
    subgraph "Service Mesh"
        A[Service Registry] --> B[Load Balancer]
        B --> C[Health Monitor]
        C --> D[Circuit Breaker]
    end
    
    subgraph "Services"
        E[Service A] --> A
        F[Service B] --> A
        G[Service C] --> A
    end
    
    D --> E
    D --> F
    D --> G
```

## Components and Interfaces

### Data Ingestion Layer

#### Component Integration Overview
The Data Ingestion Layer consists of multiple specialized clients that feed into a central orchestration service:

```kotlin
// High-level system interfaces for data ingestion
interface DataIngestionComponent {
    suspend fun start(): Result<Unit>
    suspend fun stop(): Result<Unit>
    fun getHealthStatus(): HealthStatus
    fun publishEvents(eventBus: EventBus): Job
}

interface EventBus {
    suspend fun publish(topic: String, event: MarketEvent): Result<Unit>
    fun subscribe(topic: String): Flow<MarketEvent>
}

// Standardized market event for system-wide communication
data class MarketEvent(
    val id: String,
    val symbol: String,
    val eventType: EventType,
    val timestamp: Instant,
    val source: String,
    val data: JsonObject,
    val priority: Priority,
    val metadata: Map<String, Any> = emptyMap()
)
```

#### Component Responsibilities
- **Benzinga Client (Component A)**: Streams news, earnings, and analyst insights → Publishes to `benzinga-events` topic
- **Alpha Vantage Client (Component B)**: Streams price data and technical indicators → Publishes to `alphavantage-events` topic  
- **Financial Modeling Prep Client (Component C)**: Streams fundamental data → Publishes to `fmp-events` topic
- **Data Ingestion Service (Component D)**: Orchestrates all clients, handles multi-source aggregation → Publishes to `aggregated-events` topic

*Detailed implementation specifications are maintained in individual component specs:*
- `benzinga-client/.kiro/specs/benzinga-client-enhancement/`
- `alpha-vantage-client/.kiro/specs/alpha-vantage-client-implementation/`
- `financial-modeling-prep-client/.kiro/specs/fmp-client-implementation/`
- `data-ingestion-service/.kiro/specs/data-ingestion-orchestrator/`

#### Data Ingestion Service (Component D)
**Purpose**: Orchestrate multiple data source components and provide unified event stream
**Technology**: Kotlin with Ktor, consumes from multiple Kafka topics

```kotlin
interface DataIngestionOrchestrator {
    suspend fun start(): Result<Unit>
    suspend fun configureSourceWeights(weights: Map<String, Double>): Result<Unit>
    fun getAggregatedEventStream(): Flow<AggregatedMarketEvent>
    fun getSourceHealthStatus(): Map<String, HealthStatus>
}

data class AggregatedMarketEvent(
    val primaryEvent: MarketEvent,
    val supportingEvents: List<MarketEvent>,
    val confidence: Double,
    val aggregationMetadata: AggregationMetadata
)

data class AggregationMetadata(
    val sourceCount: Int,
    val consensusLevel: Double,
    val conflictingData: List<DataConflict>,
    val aggregationTimestamp: Instant
)
```

**Integration Pattern**:
1. Consumes from `benzinga-events`, `alphavantage-events`, `fmp-events` topics
2. Performs cross-source validation and conflict resolution
3. Publishes aggregated events to `market-events` topic for Event Router consumption

*Detailed orchestration logic and multi-source algorithms are specified in:*
`data-ingestion-service/.kiro/specs/data-ingestion-orchestrator/`

### Event Processing Layer

#### Event Router (Component E)
**Purpose**: Intelligent classification and routing of market events
**Technology**: Kotlin with Kafka producer
**Key Interfaces**:
```kotlin
interface EventRouter {
    suspend fun routeEvent(event: MarketEvent): Result<Unit>
    suspend fun classifyEvent(event: MarketEvent): EventClassification
}

data class EventClassification(
    val priority: Priority, // HIGH, MEDIUM, LOW
    val category: Category, // EARNINGS, NEWS, TECHNICAL
    val processingPath: ProcessingPath, // FAST, BACKGROUND, BOTH
    val confidence: Double
)

enum class Priority { HIGH, MEDIUM, LOW }
enum class ProcessingPath { FAST, BACKGROUND, BOTH }
```

### Fast Path Components

#### Scenario Cache (Component F)
**Purpose**: Ultra-fast lookup of pre-computed scenarios
**Technology**: Redis with Kotlin coroutines
**Key Interfaces**:
```kotlin
interface ScenarioCache {
    suspend fun lookup(event: MarketEvent): CacheResult<Scenario>
    suspend fun store(key: String, scenario: Scenario, ttl: Duration): Result<Unit>
    suspend fun invalidate(pattern: String): Result<Unit>
}

data class Scenario(
    val id: String,
    val symbol: String,
    val eventType: String,
    val recommendation: Recommendation,
    val confidence: Double,
    val reasoning: String,
    val createdAt: Instant
)
```

#### Instant Signal Generator (Component G)
**Purpose**: Generate trading signals from cached scenarios
**Technology**: Kotlin with high-performance processing
**Key Interfaces**:
```kotlin
interface InstantSignalGenerator {
    suspend fun generateSignal(scenario: Scenario, event: MarketEvent): Result<TradingSignal>
    suspend fun validateSignal(signal: TradingSignal): Result<TradingSignal>
}

data class TradingSignal(
    val symbol: String,
    val recommendation: Recommendation, // BUY, SELL, HOLD
    val confidence: Double,
    val reasoning: String,
    val timestamp: Instant,
    val source: String,
    val metadata: Map<String, Any>
)
```

### Background Processing Components

#### Data Reconciliation Engine (Component J)
**Purpose**: Cross-validate data from multiple sources
**Technology**: Kotlin with parallel processing
**Key Interfaces**:
```kotlin
interface DataReconciliationEngine {
    suspend fun reconcile(dataPoints: List<DataPoint>): Result<ReconciledData>
    suspend fun detectConflicts(dataPoints: List<DataPoint>): List<DataConflict>
    suspend fun resolveConflict(conflict: DataConflict): Result<DataPoint>
}

data class ReconciledData(
    val symbol: String,
    val timestamp: Instant,
    val data: JsonObject,
    val sources: List<String>,
    val confidence: Double,
    val conflicts: List<DataConflict>
)
```

#### News Analysis Engine (Component L)
**Purpose**: NLP-based sentiment analysis of news content
**Technology**: Kotlin with ML libraries
**Key Interfaces**:
```kotlin
interface NewsAnalysisEngine {
    suspend fun analyzeSentiment(news: NewsItem): Result<SentimentAnalysis>
    suspend fun extractEntities(news: NewsItem): Result<List<Entity>>
    suspend fun categorizeNews(news: NewsItem): Result<NewsCategory>
}

data class SentimentAnalysis(
    val sentiment: Sentiment, // POSITIVE, NEGATIVE, NEUTRAL
    val score: Double, // -1.0 to 1.0
    val confidence: Double,
    val keyPhrases: List<String>
)
```

#### Technical Analysis Engine (Component M)
**Purpose**: Calculate technical indicators and patterns
**Technology**: Kotlin with mathematical libraries
**Key Interfaces**:
```kotlin
interface TechnicalAnalysisEngine {
    suspend fun calculateIndicators(symbol: String, period: TimePeriod): Result<TechnicalIndicators>
    suspend fun detectPatterns(priceData: List<PricePoint>): Result<List<Pattern>>
    suspend fun generateTechnicalSignal(indicators: TechnicalIndicators): Result<TechnicalSignal>
}

data class TechnicalIndicators(
    val rsi: Double,
    val macd: MACD,
    val bollingerBands: BollingerBands,
    val movingAverages: MovingAverages,
    val volume: VolumeIndicators
)
```

#### Recommendation Engine (Component N)
**Purpose**: ML-based comprehensive recommendation generation
**Technology**: Kotlin with ML frameworks
**Key Interfaces**:
```kotlin
interface RecommendationEngine {
    suspend fun generateRecommendation(
        fundamentalData: FundamentalData,
        technicalData: TechnicalIndicators,
        sentimentData: SentimentAnalysis
    ): Result<ComprehensiveRecommendation>
    
    suspend fun updateModel(feedback: RecommendationFeedback): Result<Unit>
}

data class ComprehensiveRecommendation(
    val symbol: String,
    val recommendation: Recommendation,
    val confidence: Double,
    val reasoning: DetailedReasoning,
    val riskAssessment: RiskAssessment,
    val priceTargets: PriceTargets,
    val timeHorizon: TimeHorizon
)
```

### Communication Layer

#### WebSocket Gateway (Component H)
**Purpose**: Real-time bidirectional communication with users
**Technology**: Kotlin with Ktor WebSocket server
**Key Interfaces**:
```kotlin
interface WebSocketGateway {
    suspend fun broadcast(message: Message, filter: UserFilter? = null): Result<Unit>
    suspend fun sendToUser(userId: String, message: Message): Result<Unit>
    fun onUserMessage(handler: (userId: String, message: UserMessage) -> Unit)
    fun getUserConnections(): Map<String, ConnectionInfo>
}

data class Message(
    val type: MessageType,
    val payload: JsonObject,
    val timestamp: Instant,
    val priority: Priority = Priority.MEDIUM
)

enum class MessageType {
    INSTANT_SIGNAL,
    COMPREHENSIVE_ANALYSIS,
    HEALTH_UPDATE,
    CHAT_RESPONSE,
    SYSTEM_NOTIFICATION
}
```

### Storage Layer

#### Time Series Database (Component S)
**Purpose**: Efficient storage and retrieval of time-series market data
**Technology**: InfluxDB with Kotlin client
**Key Interfaces**:
```kotlin
interface TimeSeriesDatabase {
    suspend fun write(measurement: String, tags: Map<String, String>, fields: Map<String, Any>, timestamp: Instant): Result<Unit>
    suspend fun query(query: String): Result<List<TimeSeriesPoint>>
    suspend fun queryRange(measurement: String, start: Instant, end: Instant, filters: Map<String, String>): Result<List<TimeSeriesPoint>>
}
```

#### Document Store (Component T)
**Purpose**: Storage of structured documents and analysis results
**Technology**: PostgreSQL with Kotlin Exposed ORM
**Key Interfaces**:
```kotlin
interface DocumentStore {
    suspend fun store(collection: String, document: JsonObject): Result<String>
    suspend fun find(collection: String, query: JsonObject): Result<List<JsonObject>>
    suspend fun update(collection: String, id: String, updates: JsonObject): Result<Unit>
    suspend fun delete(collection: String, id: String): Result<Unit>
}
```

## Data Models

### Core Data Types
```kotlin
// Market Data
data class PricePoint(
    val symbol: String,
    val timestamp: Instant,
    val open: BigDecimal,
    val high: BigDecimal,
    val low: BigDecimal,
    val close: BigDecimal,
    val volume: Long
)

data class NewsItem(
    val id: String,
    val symbol: String,
    val headline: String,
    val content: String,
    val source: String,
    val publishedAt: Instant,
    val url: String?
)

// Analysis Results
data class DetailedReasoning(
    val fundamentalFactors: List<Factor>,
    val technicalFactors: List<Factor>,
    val sentimentFactors: List<Factor>,
    val riskFactors: List<Factor>
)

data class Factor(
    val name: String,
    val value: String,
    val weight: Double,
    val impact: Impact // POSITIVE, NEGATIVE, NEUTRAL
)

// User Management
data class User(
    val id: String,
    val email: String,
    val watchlist: List<String>,
    val focusStocks: List<String>,
    val preferences: UserPreferences
)

data class UserPreferences(
    val confidenceThreshold: Double,
    val notificationMethods: List<NotificationMethod>,
    val riskTolerance: RiskTolerance
)
```

## Error Handling

### Error Types and Recovery Strategies
```kotlin
sealed class SystemError {
    data class DataSourceError(val source: String, val cause: Throwable) : SystemError()
    data class ProcessingError(val component: String, val cause: Throwable) : SystemError()
    data class CommunicationError(val target: String, val cause: Throwable) : SystemError()
    data class ValidationError(val field: String, val message: String) : SystemError()
}

interface ErrorHandler {
    suspend fun handleError(error: SystemError): ErrorResponse
    suspend fun shouldRetry(error: SystemError): Boolean
    suspend fun getRetryDelay(error: SystemError, attempt: Int): Duration
}
```

### Circuit Breaker Pattern
```kotlin
class CircuitBreaker(
    private val failureThreshold: Int = 5,
    private val recoveryTimeout: Duration = Duration.ofMinutes(1)
) {
    private var state: CircuitState = CircuitState.CLOSED
    private var failureCount: Int = 0
    private var lastFailureTime: Instant? = null
    
    suspend fun <T> execute(operation: suspend () -> T): Result<T> {
        return when (state) {
            CircuitState.CLOSED -> executeOperation(operation)
            CircuitState.OPEN -> checkRecovery(operation)
            CircuitState.HALF_OPEN -> executeWithRecovery(operation)
        }
    }
}
```

## Testing Strategy

### Component Testing Approach
```kotlin
// Unit Tests
class InstantSignalGeneratorTest {
    @Test
    fun `should generate BUY signal for positive earnings beat`() = runTest {
        val scenario = createEarningsBeatScenario()
        val event = createEarningsEvent()
        
        val result = signalGenerator.generateSignal(scenario, event)
        
        assertThat(result.isSuccess).isTrue()
        assertThat(result.getOrNull()?.recommendation).isEqualTo(Recommendation.BUY)
    }
}

// Integration Tests
class DataIngestionIntegrationTest {
    @Test
    fun `should aggregate data from multiple sources`() = runTest {
        val benzingaData = createBenzingaDataPoint()
        val alphaVantageData = createAlphaVantageDataPoint()
        
        dataIngestionService.processData(benzingaData)
        dataIngestionService.processData(alphaVantageData)
        
        val aggregated = dataIngestionService.getAggregatedData("AAPL")
        assertThat(aggregated.sources).hasSize(2)
    }
}

// End-to-End Tests
class SystemEndToEndTest {
    @Test
    fun `should deliver signal within 1 second for cached scenario`() = runTest {
        val startTime = Instant.now()
        
        // Simulate market event
        eventRouter.routeEvent(createEarningsEvent())
        
        // Wait for signal
        val signal = signalReceiver.waitForSignal(Duration.ofSeconds(2))
        val endTime = Instant.now()
        
        assertThat(signal).isNotNull()
        assertThat(Duration.between(startTime, endTime)).isLessThan(Duration.ofSeconds(1))
    }
}
```

## Deployment Architecture

### Container Strategy
```yaml
# docker-compose.yml
version: '3.8'
services:
  benzinga-client:
    build: ./benzinga-client
    environment:
      - KAFKA_BROKERS=kafka:9092
      - REDIS_URL=redis:6379
    depends_on:
      - kafka
      - redis
  
  event-router:
    build: ./event-router
    environment:
      - KAFKA_BROKERS=kafka:9092
    depends_on:
      - kafka
  
  instant-signal-generator:
    build: ./instant-signal-generator
    environment:
      - KAFKA_BROKERS=kafka:9092
      - REDIS_URL=redis:6379
    depends_on:
      - kafka
      - redis
```

### Kubernetes Deployment
```yaml
# k8s-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: instant-signal-generator
spec:
  replicas: 3
  selector:
    matchLabels:
      app: instant-signal-generator
  template:
    metadata:
      labels:
        app: instant-signal-generator
    spec:
      containers:
      - name: instant-signal-generator
        image: stock-adaptors/instant-signal-generator:latest
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        env:
        - name: KAFKA_BROKERS
          value: "kafka-service:9092"
        - name: REDIS_URL
          value: "redis-service:6379"
```

## Monitoring and Observability

### Metrics Collection
```kotlin
interface MetricsCollector {
    fun recordLatency(component: String, operation: String, duration: Duration)
    fun incrementCounter(metric: String, tags: Map<String, String> = emptyMap())
    fun recordGauge(metric: String, value: Double, tags: Map<String, String> = emptyMap())
}

// Usage example
class InstantSignalGenerator(private val metrics: MetricsCollector) {
    suspend fun generateSignal(scenario: Scenario, event: MarketEvent): Result<TradingSignal> {
        val startTime = Instant.now()
        
        return try {
            val signal = processSignal(scenario, event)
            metrics.recordLatency("signal_generation", "process", Duration.between(startTime, Instant.now()))
            metrics.incrementCounter("signals_generated", mapOf("symbol" to event.symbol))
            Result.success(signal)
        } catch (e: Exception) {
            metrics.incrementCounter("signal_generation_errors", mapOf("error_type" to e.javaClass.simpleName))
            Result.failure(e)
        }
    }
}
```

### Health Checks
```kotlin
interface HealthCheck {
    suspend fun check(): HealthStatus
}

data class HealthStatus(
    val status: Status, // HEALTHY, DEGRADED, UNHEALTHY
    val details: Map<String, Any>,
    val timestamp: Instant
)

class ComponentHealthCheck(
    private val dependencies: List<HealthCheck>
) : HealthCheck {
    override suspend fun check(): HealthStatus {
        val dependencyStatuses = dependencies.map { it.check() }
        val overallStatus = determineOverallStatus(dependencyStatuses)
        
        return HealthStatus(
            status = overallStatus,
            details = mapOf(
                "dependencies" to dependencyStatuses,
                "uptime" to getUptime()
            ),
            timestamp = Instant.now()
        )
    }
}
```

This design document provides a comprehensive blueprint for implementing the Stock Adaptors AI System as a scalable, component-based architecture that maintains the performance characteristics of the original system while providing better maintainability, scalability, and reliability.