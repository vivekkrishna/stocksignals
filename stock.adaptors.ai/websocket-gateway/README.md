# WebSocket Gateway - Component H

**Architecture Component**: H[WebSocket Gateway] - Dual Processing Strategy

## Overview

The WebSocket Gateway is the real-time communication hub that delivers instant signals and progressive analysis updates to connected clients. It manages WebSocket connections, handles user subscriptions, and ensures sub-second delivery of trading signals.

## Milestone 1.3: Real-Time Communication Gateway

**Goal**: Establish reliable WebSocket connections for real-time signal delivery to frontend clients.

### Success Criteria
- [ ] Accept WebSocket connections from multiple clients
- [ ] Handle user subscriptions to specific stocks
- [ ] Deliver signals with < 100ms latency
- [ ] Support progressive message enhancement (fast signal → detailed analysis)
- [ ] Maintain connection health and automatic reconnection
- [ ] Handle concurrent connections (100+ users)

### Message Flow Architecture

```mermaid
sequenceDiagram
    participant Client as Frontend Client
    participant WS as WebSocket Gateway
    participant ISG as Instant Signal Generator
    participant EA as Enhanced Analysis
    participant Sub as Subscription Manager

    Note over Client,Sub: WebSocket Gateway Message Flow

    %% Connection Setup
    Client->>WS: WebSocket Connect
    WS->>Sub: Register Client
    WS-->>Client: Connection Confirmed
    
    %% Subscription Management
    Client->>WS: Subscribe to AAPL, TSLA
    WS->>Sub: Update Subscriptions
    Sub-->>WS: Subscription Confirmed
    WS-->>Client: Subscription Ack
    
    %% Fast Path Signal Delivery
    ISG->>WS: Instant Signal (AAPL BUY, 85% confidence)
    WS->>Sub: Check Subscriptions
    Sub-->>WS: Client subscribed to AAPL
    WS-->>Client: {"type":"signal","symbol":"AAPL","action":"BUY","confidence":0.85}
    
    Note over Client: User sees signal in 1.2 seconds
    
    %% Progressive Enhancement
    EA->>WS: Enhanced Analysis (AAPL BUY, 92% confidence + reasoning)
    WS->>Sub: Check Subscriptions
    Sub-->>WS: Client subscribed to AAPL
    WS-->>Client: {"type":"enhancement","symbol":"AAPL","confidence":0.92,"reasoning":"..."}
    
    Note over Client: User sees detailed analysis in 60 seconds
    
    %% Connection Health
    loop Every 30 seconds
        WS-->>Client: Ping
        Client-->>WS: Pong
    end
```

## Implementation Structure

```
websocket-gateway/
├── src/
│   ├── main/
│   │   ├── kotlin/
│   │   │   ├── WebSocketGateway.kt      # Main gateway server
│   │   │   ├── ConnectionManager.kt     # Client connection management
│   │   │   ├── SubscriptionManager.kt   # User subscription handling
│   │   │   ├── MessageRouter.kt         # Route messages to subscribers
│   │   │   ├── HealthMonitor.kt         # Connection health monitoring
│   │   │   └── models/
│   │   │       ├── ClientConnection.kt  # Connection metadata
│   │   │       ├── Subscription.kt      # User subscription data
│   │   │       ├── SignalMessage.kt     # Signal message format
│   │   │       └── GatewayMetrics.kt    # Performance metrics
│   │   └── resources/
│   │       └── gateway-config.yaml      # Gateway configuration
│   └── test/
│       └── kotlin/
│           ├── WebSocketGatewayTest.kt
│           ├── ConnectionManagerTest.kt
│           └── MessageRouterTest.kt
├── build.gradle.kts
└── README.md
```

## Key Interfaces

```kotlin
interface WebSocketGateway {
    suspend fun start(port: Int)
    suspend fun stop()
    suspend fun broadcastSignal(signal: SignalMessage)
    suspend fun sendToSubscribers(symbol: String, message: Any)
    fun getConnectionCount(): Int
    fun getMetrics(): GatewayMetrics
}

data class SignalMessage(
    val type: MessageType,
    val symbol: String,
    val action: TradeAction,
    val confidence: Double,
    val price: Double?,
    val reasoning: String?,
    val timestamp: Instant,
    val messageId: String
)

enum class MessageType {
    SIGNAL,        // Fast path instant signal
    ENHANCEMENT,   // Background path detailed analysis
    PRICE_UPDATE,  // Real-time price updates
    NEWS_ALERT,    // Breaking news notifications
    SYSTEM_STATUS  // System health updates
}

data class ClientConnection(
    val id: String,
    val session: WebSocketSession,
    val subscriptions: Set<String>,
    val connectedAt: Instant,
    val lastPing: Instant
)
```

## Message Protocols

### Client → Server Messages

```json
// Subscribe to stocks
{
  "type": "subscribe",
  "symbols": ["AAPL", "TSLA", "NVDA"],
  "messageId": "sub-001"
}

// Unsubscribe from stocks
{
  "type": "unsubscribe", 
  "symbols": ["AAPL"],
  "messageId": "unsub-001"
}

// Heartbeat response
{
  "type": "pong",
  "timestamp": "2025-01-15T14:30:15.123Z"
}
```

### Server → Client Messages

```json
// Instant signal (fast path)
{
  "type": "signal",
  "symbol": "AAPL",
  "action": "BUY",
  "confidence": 0.85,
  "price": 185.42,
  "timestamp": "2025-01-15T14:30:15.123Z",
  "messageId": "sig-001"
}

// Enhanced analysis (background path)
{
  "type": "enhancement",
  "symbol": "AAPL", 
  "confidence": 0.92,
  "reasoning": "Earnings beat expectations by 4.7%. Technical indicators show bullish momentum with RSI at 65 and MACD crossover.",
  "timestamp": "2025-01-15T14:31:15.123Z",
  "messageId": "enh-001"
}

// Real-time price update
{
  "type": "price_update",
  "symbol": "AAPL",
  "price": 185.67,
  "change": 2.40,
  "changePercent": 1.31,
  "volume": 45567890,
  "timestamp": "2025-01-15T14:30:16.456Z"
}
```

## Configuration

```yaml
# gateway-config.yaml
server:
  port: 8080
  max_connections: 1000
  heartbeat_interval: 30s
  connection_timeout: 300s

message_limits:
  max_message_size: 1MB
  rate_limit_per_client: 100/minute
  
subscriptions:
  max_symbols_per_client: 50
  default_symbols: ["AAPL", "TSLA", "NVDA", "MSFT", "GOOGL"]

monitoring:
  metrics_interval: 10s
  health_check_interval: 5s
```

## Integration Points

### Input Sources
- **Component G**: Instant Signal Generator (fast path signals)
- **Component O**: Enhanced Analysis (background path analysis)
- **Component I**: User Notification (system messages)

### Output Destinations
- **Component U**: Live Stream UI (frontend clients)
- **Component V**: Chat Interface (conversational AI)
- **Component W**: Dashboard (analytics interface)

## Performance Requirements

- **Connection Setup**: < 100ms handshake time
- **Message Delivery**: < 50ms from signal generation to client
- **Concurrent Connections**: Support 1000+ simultaneous users
- **Message Throughput**: 10,000+ messages per second
- **Uptime**: 99.9% availability

## Development Commands

```bash
# Build the gateway
./gradlew build

# Start WebSocket server
./gradlew run --args="--port=8080"

# Run with test clients
./gradlew test:integration --args="--clients=10"

# Monitor connections
./gradlew run --args="--monitor --verbose"
```

## Testing

### Unit Tests
- Connection management logic
- Subscription handling
- Message routing algorithms
- Health monitoring

### Integration Tests
- Multiple client connections
- Message delivery verification
- Connection failure recovery
- Load testing with concurrent clients

### Load Testing
```bash
# Test with 100 concurrent connections
./gradlew loadTest --args="--connections=100 --duration=60s"

# Stress test message throughput
./gradlew stressTest --args="--messages-per-second=1000"
```

## Monitoring and Metrics

The WebSocket Gateway tracks:
- Active connection count
- Messages sent per second
- Average message delivery latency
- Connection failure rates
- Subscription distribution by symbol
- Memory and CPU usage per connection