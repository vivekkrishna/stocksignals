# Event Router - Component E

**Architecture Component**: E{Event Router} - Dual Processing Strategy

## Overview

The Event Router is the intelligent decision-making component that classifies incoming market events and routes them to either the fast path (1-second response) or background path (60-second analysis) based on event type, confidence, and pre-computed scenario availability.

## Milestone 1.2: Basic Event Classification

**Goal**: Implement basic event classification and routing logic for common market events.

### Success Criteria
- [ ] Classify incoming events by type (earnings, news, price movement, guidance)
- [ ] Route high-priority events to fast path processing
- [ ] Route complex events to background processing
- [ ] Maintain event processing latency under 50ms
- [ ] Log routing decisions for monitoring and debugging

### Event Classification Logic

```mermaid
flowchart TD
    A[Incoming Event] --> B{Event Type?}
    
    B -->|Earnings Beat/Miss| C[High Priority]
    B -->|Breaking News| D{Sentiment Clear?}
    B -->|Price Movement >5%| C
    B -->|Guidance Update| C
    B -->|Technical Signal| E[Medium Priority]
    B -->|General News| F[Low Priority]
    
    D -->|Yes| C
    D -->|No| E
    
    C --> G[Fast Path Route]
    E --> H[Background Path Route]
    F --> H
    
    G --> I[Scenario Cache Lookup]
    H --> J[Full Analysis Pipeline]
```

### Event Types and Routing Rules

#### Fast Path Events (< 1 second processing)
- **Earnings beats/misses** with clear direction
- **Guidance updates** (raised/lowered)
- **Price movements** > 5% in 1 minute
- **FDA approvals/rejections** (biotech stocks)
- **Merger announcements**

#### Background Path Events (60 second processing)
- **Complex news** requiring sentiment analysis
- **Technical indicator** crossovers
- **Sector rotation** signals
- **Options flow** anomalies
- **Insider trading** reports

## Implementation Structure

```
event-router/
├── src/
│   ├── main/
│   │   ├── kotlin/
│   │   │   ├── EventRouter.kt           # Main routing logic
│   │   │   ├── EventClassifier.kt       # Event type classification
│   │   │   ├── RoutingRules.kt         # Configurable routing rules
│   │   │   ├── EventPriority.kt        # Priority determination
│   │   │   └── models/
│   │   │       ├── MarketEvent.kt      # Event data model
│   │   │       ├── RoutingDecision.kt  # Routing result
│   │   │       └── EventMetrics.kt     # Performance metrics
│   │   └── resources/
│   │       └── routing-config.yaml     # Routing configuration
│   └── test/
│       └── kotlin/
│           ├── EventRouterTest.kt
│           ├── EventClassifierTest.kt
│           └── RoutingRulesTest.kt
├── build.gradle.kts
└── README.md
```

## Key Interfaces

```kotlin
interface EventRouter {
    suspend fun routeEvent(event: MarketEvent): RoutingDecision
    fun updateRoutingRules(rules: RoutingRules)
    fun getMetrics(): EventMetrics
}

data class MarketEvent(
    val symbol: String,
    val type: EventType,
    val data: Any,
    val timestamp: Instant,
    val source: String,
    val confidence: Double
)

data class RoutingDecision(
    val path: ProcessingPath, // FAST or BACKGROUND
    val priority: Priority,   // HIGH, MEDIUM, LOW
    val reasoning: String,
    val processingTimeMs: Long
)

enum class ProcessingPath {
    FAST,       // Route to Scenario Cache (Component F)
    BACKGROUND  // Route to Data Reconciliation (Component J)
}
```

## Configuration

```yaml
# routing-config.yaml
routing_rules:
  earnings:
    beat_threshold: 0.05  # 5% earnings beat
    fast_path: true
    confidence_required: 0.8
  
  news:
    sentiment_threshold: 0.7
    fast_path_keywords: ["beats", "raises", "approves", "announces"]
    background_path_default: true
  
  price_movement:
    threshold_percent: 5.0
    time_window_minutes: 1
    fast_path: true
  
  technical:
    fast_path: false
    background_path: true
```

## Integration Points

### Input Sources
- **Component A**: Benzinga Client (news, earnings)
- **Component B**: Alpha Vantage Client (price data)
- **Component C**: Financial Modeling Prep Client (fundamentals)
- **Component D**: Data Ingestion Service (aggregated events)

### Output Destinations
- **Component F**: Scenario Cache (fast path events)
- **Component J**: Data Reconciliation Engine (background path events)

## Performance Requirements

- **Event Classification**: < 10ms per event
- **Routing Decision**: < 50ms total processing time
- **Throughput**: Handle 1000+ events per second
- **Accuracy**: 95%+ correct routing decisions

## Development Commands

```bash
# Build the component
./gradlew build

# Run unit tests
./gradlew test

# Run with sample events
./gradlew run --args="--config=routing-config.yaml --sample-events"

# Monitor routing decisions
./gradlew run --args="--monitor --verbose"
```

## Monitoring and Metrics

The Event Router tracks:
- Events processed per second
- Fast path vs background path distribution
- Average processing latency
- Routing accuracy (when feedback available)
- Error rates by event type