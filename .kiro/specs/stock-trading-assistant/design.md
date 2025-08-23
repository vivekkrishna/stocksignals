# Design Document

## Overview

The Stock Trading Assistant is a high-performance, real-time financial analysis system designed to deliver actionable buy/sell/hold recommendations within seconds of news publication. The system employs a **Kotlin/Ktor backend** with event-driven processing, intelligent caching, and machine learning-based analysis to achieve sub-second response times for cached scenarios and sub-5-second response times for novel events.

**Technology Stack:**
- **Backend**: Kotlin with Ktor framework for high-performance, coroutine-based processing
- **Frontend**: TypeScript with React for responsive user interface  
- **Infrastructure**: TypeScript with AWS CDK for infrastructure as code

The architecture prioritizes speed, reliability, and transparency through a dual-pane interface featuring a live activity stream and interactive chat capabilities. The **Kotlin backend** leverages coroutines for concurrent processing and multiple data sources (Benzinga, Alpha Vantage, Financial Modeling Prep) with intelligent reconciliation and pre-processing to ensure data quality and minimize latency.

## Project Structure

The Stock Trading Assistant follows a component-based architecture where each component from the high-level architecture diagram is implemented as a separate, independently developable package under `stock.adaptors.ai/`.

```
stock-trading-assistant/
├── README.md                    # Overall project documentation
├── package.json                 # Workspace manager
├── .kiro/                      # Kiro specs and configuration
├── research/                   # Research documents and analysis
├── scripts/                    # Build, deployment, and demo scripts
├── backups/                    # Backup snapshots
├── stock.adaptors.ai/          # Component-based architecture
│   ├── README.md               # Architecture overview
│   ├── COMPONENT_MAPPING.md    # Component to implementation mapping
│   │
│   ├── # Data Ingestion Layer
│   ├── benzinga-client/        # Component A: Benzinga API client
│   ├── alpha-vantage-client/   # Component B: Alpha Vantage client
│   ├── financial-modeling-prep-client/ # Component C: FMP client
│   ├── data-ingestion-service/ # Component D: Multi-source orchestrator
│   │
│   ├── # Dual Processing Strategy
│   ├── event-router/           # Component E: Event classification
│   ├── scenario-cache/         # Component F: Redis scenario lookup
│   ├── instant-signal-generator/ # Component G: Fast path signals
│   ├── websocket-gateway/      # Component H: Real-time communication
│   ├── user-notification/      # Component I: Notification delivery
│   ├── data-reconciliation-engine/ # Component J: Data validation
│   ├── event-stream-processor/ # Component K: Background processing
│   ├── news-analysis-engine/   # Component L: NLP sentiment analysis
│   ├── technical-analysis-engine/ # Component M: Technical indicators
│   ├── recommendation-engine/  # Component N: ML recommendations
│   ├── enhanced-analysis/      # Component O: Progressive enhancement
│   │
│   ├── # Pre-Processing (Offline)
│   ├── earnings-calendar/      # Component P: Scheduled events
│   ├── scenario-precomputation/ # Component Q: Offline scenarios
│   ├── redis-cache/           # Component R: Cache management
│   │
│   ├── # Storage Layer
│   ├── timeseries-db/         # Component S: Time series data
│   ├── document-store/        # Component T: Document storage
│   │
│   └── # Frontend Components
│       ├── live-stream-ui/    # Component U: Real-time visualization
│       ├── chat-interface/    # Component V: Conversational AI
│       └── dashboard/         # Component W: Trading dashboard
│
├── # Legacy Structure (being migrated)
├── backend/                    # Legacy backend (being decomposed)
├── frontend/                   # Legacy frontend (being enhanced)
├── common-utils/              # Shared utilities (being distributed)
└── infra/                     # Infrastructure as code
```

### Package Dependencies

```mermaid
graph TD
    A[common-utils] --> B[backend]
    A --> C[frontend]
    
    subgraph "common-utils"
        A1[Signal Types]
        A2[Interfaces]
        A3[Shared Models]
    end
    
    subgraph "backend"
        B1[WebSocket Server]
        B2[Data Sources]
        B3[DI Container]
        B4[Business Logic]
    end
    
    subgraph "frontend"
        C1[React Components]
        C2[WebSocket Client]
        C3[UI Logic]
    end
```

### Development Workflow and Milestones

The development follows a phased approach with specific milestones for each component:

#### Phase 1: Foundation Components (Current Priority)

**Milestone 1.1: BenzingaClient Real-Time Streaming** ⭐ **CURRENT FOCUS**
```bash
cd stock.adaptors.ai/benzinga-client
./gradlew run --args="stream --stocks=AAPL,TSLA,NVDA,MSFT,GOOGL"
```
**Success Criteria**: Stream real-time stock data in terminal with sub-second latency

**Milestone 1.2: Event Router Basic Classification**
```bash
cd stock.adaptors.ai/event-router
./gradlew run --args="--config=routing-config.yaml"
```
**Success Criteria**: Route events to fast/background paths with <50ms processing time

**Milestone 1.3: WebSocket Gateway**
```bash
cd stock.adaptors.ai/websocket-gateway
./gradlew run --args="--port=8080"
```
**Success Criteria**: Deliver signals to frontend with <100ms latency

#### Component Development Commands

```bash
# Current Priority: Complete BenzingaClient streaming
cd stock.adaptors.ai/benzinga-client
./gradlew build                 # Build Kotlin client
./gradlew test                  # Run unit tests
./gradlew integrationTest       # Test with real Benzinga API
./gradlew run                   # Start terminal streaming

# Event Router (Milestone 1.2)
cd stock.adaptors.ai/event-router
./gradlew build
./gradlew run --args="--monitor --verbose"

# WebSocket Gateway (Milestone 1.3)
cd stock.adaptors.ai/websocket-gateway
./gradlew build
./gradlew run --args="--port=8080"
./gradlew loadTest --args="--connections=100"

# Legacy System (being migrated)
cd backend
./gradlew build                 # Legacy backend
cd frontend
npm start                       # Legacy frontend
cd infra
cdk deploy                      # Infrastructure
```

#### Development Progress Tracking

Each component includes:
- **README.md**: Component overview and milestone definition
- **build.gradle.kts**: Kotlin build configuration
- **src/main/kotlin/**: Component implementation
- **src/test/kotlin/**: Unit and integration tests
- **Milestone tracking**: Clear success criteria and dependencies

## Competitive Market Analysis

### Market Response Speed Landscape

**Speed Tiers in Financial Markets**:
1. **Tier 1 (1-10ms)**: High-Frequency Trading with direct market feeds and co-location
2. **Tier 2 (10-100ms)**: Institutional platforms (Bloomberg Terminal, Reuters Eikon)
3. **Tier 3 (100ms-1s)**: Professional trading platforms with premium data feeds
4. **Tier 4 (1-5s)**: Advanced retail platforms with real-time APIs
5. **Tier 5 (30-300s)**: Standard retail platforms (Yahoo Finance, Google Finance)

**Our Competitive Position**: 
- **Target Tier**: Tier 3 (Professional Platforms) with <1 second instant signals
- **Primary Competition**: TradingView Pro, Interactive Brokers, thinkorswim (1-5 second response)
- **Speed Advantage**: 2-5x faster than professional platforms, 50-300x faster than retail
- **Market Opportunity**: 100K+ professional traders paying $100-500/month
- **Focus Strategy**: 5-10 high-value stocks (AAPL, TSLA, NVDA, MSFT, GOOGL) with 99% accuracy

### Speed-First Architecture Design

**Traditional Flow (Slow - 7+ seconds)**:
```
News → Reconciliation → Sentiment → Technical → Recommendation → User
 1s        2s            2s         1s          1s            = 7s
```

**Our Speed-First Flow (Fast - 1.2 seconds)**:
```
News → Instant Signal → User Notification
 1s       0.1s           0.1s        = 1.2s

Parallel Background:
Reconciliation (2s) || Sentiment (2s) || Technical (1s) → Enhanced Recommendation (3-5s)
```

**Focus Stock Strategy**:
- **Top 5 Stocks** (AAPL, TSLA, NVDA, MSFT, GOOGL): 80% of processing resources
- **Next 5 Stocks** (AMZN, META, AMD, NFLX, SPY): 20% of processing resources
- **Dedicated WebSocket connections** per focus stock
- **Stock-specific pattern recognition** and caching strategies

**Skip-and-Validate Approach**:
1. **Instant Signal**: Use pre-validated, high-confidence sources (skip reconciliation)
2. **Background Validation**: Run full reconciliation and analysis pipeline
3. **Progressive Enhancement**: Update user with enhanced confidence and reasoning
4. **Conflict Resolution**: Flag any background conflicts for manual review

### Speed Strategy vs Market Reality

**What We Cannot Beat** (Architectural Limitations):
- **HFT Algorithms** (1-10ms): Require $10K+/month direct feeds, co-location, custom hardware
- **Institutional Platforms** (10-100ms): Bloomberg Terminal ($2K+/month), private networks

**What We Can Dominate** (Clear Opportunity):
- **Retail Platforms** (30-300s): TradingView alerts, Robinhood notifications, manual analysis
- **Small Investment Firms** (2-10 minutes): Basic tools with manual processes
- **Individual Traders** (1-5 minutes): Discord alerts, Twitter scanning, manual research

**Competitive Moats**:
1. **Speed Moat**: 5-50x faster than retail competition through real-time APIs and pre-processing
2. **Analysis Moat**: AI-powered multi-factor analysis vs manual interpretation
3. **Coverage Moat**: 24/7 multi-source monitoring vs single-source, business-hours coverage

### Real-World Market Response Examples

**Apple (AAPL) Q1 2024 Earnings**:
- HFT Response: <10ms → 3% price movement in 30 seconds
- Our Target: <6 seconds → Still capture 90%+ of subsequent movement
- Retail Average: 30-300 seconds → Miss initial movement entirely

**Tesla (TSLA) Guidance Update**:
- Algorithm Response: ~50ms → 5% movement in 15 seconds  
- Our Target: <3 seconds → Capture majority of movement
- Retail Average: 60-300 seconds → Significant opportunity loss

**Key Insight**: We don't need to beat HFT to provide massive value to retail traders

## Architecture

### Architecture Decision Rationale

**Microservices vs Monolithic Architecture**:
- **Chosen**: Microservices architecture with event-driven communication
- **Alternatives Considered**:
  - Monolithic architecture: Rejected due to scalability limitations and deployment complexity
  - Serverless architecture: Rejected due to cold start latency and state management challenges
- **Justification**: Microservices enable independent scaling of compute-intensive components (news analysis, recommendation engine) while maintaining system resilience

**Communication Pattern**:
- **Chosen**: Event-driven architecture with AWS MSK (Managed Kafka) for high-throughput streaming
- **Real-time Communication**: API Gateway WebSocket for <50ms user notifications
- **GraphQL**: AWS AppSync for rich chat interface with complex queries
- **Alternatives Considered**:
  - SQS instead of MSK: Rejected due to throughput limits (300 msg/s vs millions/s needed)
  - Synchronous REST APIs: Rejected due to latency and cascading failure risks
  - Pure WebSocket without GraphQL: Considered for simplicity, GraphQL optional for chat
- **Justification**: MSK handles millions of messages/second with ordering guarantees, API Gateway WebSocket provides managed scaling for real-time user communication

**Database Architecture**:
- **Chosen**: AWS-optimized polyglot persistence with managed services for production scaling
- **Cache layer**: ElastiCache (Redis) for <1ms scenario lookup and session management
- **Document storage**: DocumentDB (MongoDB-compatible) for recommendations and complex queries
- **Fast key-value**: DynamoDB for ultra-fast user profiles and real-time chat data
- **Time-series data**: InfluxDB (self-hosted) for cost-effective market data storage
- **Message streaming**: MSK (Managed Kafka) for high-throughput ordered data streams
- **Alternatives Considered**:
  - SQS instead of MSK: Rejected due to throughput limits (300 msg/s vs millions/s needed)
  - Single database: Rejected due to suboptimal performance for different access patterns
  - Pure self-hosted: Rejected due to operational overhead at scale
- **Justification**: Hybrid approach balances cost, performance, and operational simplicity

### High-Level Architecture: Dual-Path Processing

```mermaid
graph TB
    subgraph "Data Ingestion Layer"
        A[Benzinga API] --> D[Data Ingestion Service]
        B[Alpha Vantage API] --> D
        C[Financial Modeling Prep] --> D
    end
    
    subgraph "Dual Processing Strategy"
        D --> E{Event Router}
        
        %% FAST PATH (1 second)
        E -->|High Priority| F[Scenario Cache Lookup]
        F --> G[Instant Signal Generator]
        G --> H[WebSocket Gateway]
        H --> I[User Notification]
        
        %% BACKGROUND PATH (60 seconds)
        E -->|Background| J[Data Reconciliation Engine]
        J --> K[Event Stream Processor]
        K --> L[News Analysis Engine]
        K --> M[Technical Analysis Engine]
        L --> N[Full Recommendation Engine]
        M --> N
        N --> O[Enhanced Analysis]
        O --> H
    end
    
    subgraph "Pre-Processing (Offline)"
        P[Earnings Calendar] --> Q[Scenario Pre-Computation]
        Q --> R[(Redis Cache)]
        R --> F
    end
    
    subgraph "Storage Layer"
        S[(Time Series DB)]
        T[(Document Store)]
        N --> S
        N --> T
    end
    
    subgraph "Frontend"
        I --> U[Live Stream UI]
        H --> V[Chat Interface]
        H --> W[Dashboard]
    end
    
    %% Timing annotations
    F -.->|<1s| G
    G -.->|<1.2s| I
    N -.->|<60s| O
    O -.->|Progressive| H
```

### Dual-Path Processing Strategy

**The key insight**: We don't process everything sequentially. Instead, we have two parallel paths:

#### **Fast Path (1.2 seconds) - Immediate Response**
```
News Event → Event Router → Scenario Cache Lookup → Instant Signal → User
    1.0s         0.05s           0.05s              0.1s        = 1.2s
```

#### **Background Path (60 seconds) - Enhanced Analysis**
```
News Event → Data Reconciliation → Full Analysis → Enhanced Signal → User
    1.0s           15s                30s             14s         = 60s
```

#### **How It Works in Practice**

**Example: Apple Earnings Beat**
```
T+0s:    News detected: "Apple beats EPS $2.46 vs $2.35"
T+1.0s:  Event Router classifies as "AAPL_EARNINGS_BEAT"
T+1.05s: Cache lookup finds pre-computed scenario
T+1.1s:  Instant signal: "AAPL BUY, Confidence 85%"
T+1.2s:  User receives notification via WebSocket

MEANWHILE (Background Processing):
T+1s-15s:   Data reconciliation across sources
T+15s-45s:  Full sentiment analysis + technical analysis
T+45s-60s:  Enhanced recommendation generation
T+60s:      User receives: "AAPL BUY, Confidence 92%, detailed reasoning"
```

### Core Components

1. **Event Router**: Intelligent routing between fast path and background processing
2. **Scenario Cache Manager**: Pre-computed analysis for <1 second responses
3. **Instant Signal Generator**: Rapid recommendation from cached scenarios
4. **Data Ingestion Service**: Multi-source data collection with rate limiting and failover
5. **Data Reconciliation Engine**: Cross-reference validation (background only)
6. **News Analysis Engine**: NLP-based sentiment analysis (background only)
7. **Technical Analysis Engine**: Technical indicator calculation (background only)
8. **Full Recommendation Engine**: ML-based decision making with comprehensive analysis
9. **WebSocket Gateway**: Real-time bidirectional communication with progressive enhancement
10. **Chat Service**: Conversational AI for recommendation explanations

## Project Structure

The Stock Trading Assistant follows a clean monorepo architecture with three main packages:

```
stock-trading-assistant/
├── common-utils/               # Shared models and utilities
│   ├── src/
│   │   ├── types/             # Signal, ConnectionStatus, WebSocketMessage
│   │   ├── interfaces/        # ISignalDataSource, IWebSocketServer, IServices
│   │   └── index.ts           # Exports all shared types and interfaces
│   ├── unit-tests/            # Unit tests for shared utilities
│   └── integ-tests/           # Integration tests for shared components
├── backend/                    # Server-side application
│   ├── src/
│   │   ├── di/                # Dependency injection container and types
│   │   ├── services/          # Business logic services (SignalService)
│   │   ├── websocket/         # WebSocket server implementation
│   │   ├── factories/         # Factory pattern implementations
│   │   ├── data-sources/      # Data source implementations (Mock, Benzinga)
│   │   └── server.ts          # Main server entry point
│   ├── unit-tests/            # Backend unit tests
│   └── integ-tests/           # Backend integration tests
└── frontend/                   # React client application
    ├── src/
    │   ├── components/        # React components (SignalCard, FocusStockSelector)
    │   ├── hooks/             # Custom React hooks (useWebSocketConnection)
    │   ├── pages/             # Page components (HomePage, StockStreamPage)
    │   └── types/             # Frontend-specific types
    ├── unit-tests/            # Frontend unit tests
    └── integ-tests/           # Frontend integration tests
```

### Package Dependencies

- **common-utils**: No dependencies (base package)
- **backend**: Depends on common-utils for shared interfaces
- **frontend**: Depends on common-utils for shared types

### Development Workflow

```bash
# Install all packages
npm install

# Build in dependency order
npm run build

# Start backend server
npm run start:backend

# Start frontend development server
npm run start:frontend

# Run all tests
npm test
```

## Components and Interfaces

### Data Ingestion Service

**Purpose**: Collect real-time market data and news from multiple sources using different ingestion strategies optimized for each data type and API capability. The system supports configurable multi-source streams where each stock can pull data from multiple sources simultaneously for signal aggregation and validation.

**Multi-Source Configuration Architecture**:

The system uses a configuration-driven approach where each stock can be configured with multiple data sources that operate simultaneously. This enables signal cross-validation, reduces false positives, and provides redundancy.

```yaml
# config/multi-source-streams.yaml
streams:
  AAPL:
    sources:
      - name: benzinga
      - name: seeking_alpha  
      - name: reuters
      - name: alpha_vantage
  TSLA:
    sources:
      - name: benzinga
      - name: financial_modeling_prep
      - name: alpha_vantage
```

**Data Ingestion Strategies by Source Type**:

#### 1. **Real-Time Market Data (Price, Volume)**
- **Method**: WebSocket connections with persistent streaming
- **Sources**: Benzinga Real-Time API, Alpha Vantage WebSocket
- **Rationale**: Market data changes continuously and requires sub-second updates
- **Implementation**: Persistent WebSocket connections with automatic reconnection
- **Fallback**: HTTP polling every 1 second if WebSocket unavailable

#### 2. **Breaking News and Events**
- **Method**: Server-Sent Events (SSE) + Webhook subscriptions
- **Sources**: Benzinga News API, Financial Modeling Prep News
- **Rationale**: News is event-driven and unpredictable timing
- **Implementation**: 
  - Primary: SSE streams for real-time news feeds
  - Secondary: Webhook endpoints for immediate news notifications
  - Tertiary: HTTP polling every 30 seconds as fallback
- **Timing**: Must process within 5 seconds per Requirement 1.2

#### 3. **Scheduled Events (Earnings, Guidance)**
- **Method**: Hybrid approach - Scheduled polling + Event subscriptions
- **Sources**: All APIs for comprehensive coverage
- **Implementation**:
  - **Pre-event**: Scheduled polling 24h, 1h, 15min before known events
  - **Event window**: Intensive polling every 10 seconds during earnings calls
  - **Post-event**: Return to normal polling after 2 hours
- **Timing**: Must process within 2 minutes per Requirement 3.1

#### 4. **Historical and Reference Data**
- **Method**: Batch HTTP requests with caching
- **Sources**: All APIs for data reconciliation
- **Implementation**: Daily batch updates with incremental refreshes
- **Timing**: Non-critical, processed during off-market hours

**Key Interfaces**:
- `DataSource` interface for pluggable data providers
- `DataPoint` standardized data structure
- `IngestionMetrics` for monitoring and performance tracking
- `MultiSourceConfig` for configuring source combinations per stock
- `SourceRegistry` for managing and instantiating configured data sources

**Multi-Source Stream Manager**:

The Multi-Source Stream Manager orchestrates multiple data sources per stock, handling configuration loading, source instantiation, and data aggregation.

```typescript
interface MultiSourceStreamManager {
  loadConfiguration(config: MultiSourceConfig): Promise<void>;
  subscribeToStock(symbol: string): Promise<void>;
  unsubscribeFromStock(symbol: string): Promise<void>;
  onAggregatedData(callback: (data: AggregatedDataPoint) => void): void;
  getSourceHealth(symbol: string): Record<string, HealthStatus>;
}

interface AggregatedDataPoint {
  symbol: string;
  timestamp: Date;
  type: 'price' | 'news' | 'earnings' | 'guidance';
  sources: DataPoint[]; // Array of data points from different sources
  primarySource: string; // Source used for primary signal
}
```

**Implementation Details**:
- Concurrent connection pools for each data source
- Exponential backoff retry logic with circuit breakers
- Rate limiting compliance for API quotas
- Real-time health monitoring and automatic failover
- Configuration-driven source instantiation and management
- Per-stock source orchestration with independent health monitoring

```typescript
interface DataSource {
  connect(): Promise<void>;
  subscribe(symbols: string[]): void;
  onData(callback: (data: DataPoint) => void): void;
  getHealthStatus(): HealthStatus;
  getName(): string;
}

interface DataPoint {
  symbol: string;
  timestamp: Date;
  type: 'price' | 'news' | 'earnings' | 'guidance';
  data: any;
  source: string;
  confidence: number;
}

interface MultiSourceConfig {
  streams: Record<string, StockSourceConfig>;
}

interface StockSourceConfig {
  sources: SourceConfig[];
}

interface SourceConfig {
  name: string;
  // Future expansion: type, weight, enabled, etc.
}

interface SourceRegistry {
  registerSource(name: string, factory: () => DataSource): void;
  createSource(name: string): DataSource;
  getAvailableSources(): string[];
}
```

#### Data Ingestion Strategies by Data Type

The data ingestion service uses different strategies optimized for each type of financial data, balancing real-time requirements with API limitations and costs.

```mermaid
flowchart TD
    subgraph "Data Types & Ingestion Methods"
        subgraph "Real-Time Market Data"
            A1[Price Updates] --> B1[WebSocket Stream]
            A2[Volume Data] --> B1
            A3[Technical Indicators] --> B1
            B1 --> C1[Sub-second Updates]
        end
        
        subgraph "Breaking News & Events"
            A4[Company News] --> B2[Server-Sent Events]
            A5[Sector News] --> B2
            A6[Regulatory Filings] --> B3[Webhook Notifications]
            B2 --> C2[5-second Processing]
            B3 --> C2
        end
        
        subgraph "Scheduled Events"
            A7[Earnings Reports] --> B4[Scheduled Polling]
            A8[Guidance Updates] --> B4
            A9[Conference Calls] --> B4
            B4 --> C3[2-minute Processing]
        end
        
        subgraph "Reference Data"
            A10[Company Profiles] --> B5[Batch HTTP]
            A11[Historical Prices] --> B5
            A12[Sector Classifications] --> B5
            B5 --> C4[Daily Updates]
        end
    end
    
    subgraph "API Sources"
        D1[Benzinga WebSocket]
        D2[Benzinga News SSE]
        D3[Alpha Vantage API]
        D4[Financial Modeling Prep]
    end
    
    subgraph "Ingestion Infrastructure"
        E1[Connection Manager]
        E2[Rate Limiter]
        E3[Circuit Breaker]
        E4[Health Monitor]
    end
    
    %% Connections
    B1 --> D1
    B2 --> D2
    B3 --> D2
    B4 --> D3
    B4 --> D4
    B5 --> D3
    B5 --> D4
    
    %% Infrastructure
    D1 --> E1
    D2 --> E1
    D3 --> E2
    D4 --> E2
    E1 --> E3
    E2 --> E3
    E3 --> E4
    
    style B1 fill:#e8f5e8
    style B2 fill:#fff3cd
    style B3 fill:#fff3cd
    style B4 fill:#f8d7da
    style B5 fill:#d1ecf1
```

#### Dual-Path Processing Flow

```mermaid
sequenceDiagram
    participant User as Trading User
    participant WS as WebSocket Gateway
    participant ER as Event Router
    participant SC as Scenario Cache
    participant ISG as Instant Signal Generator
    participant DRE as Data Reconciliation Engine
    participant NAE as News Analysis Engine
    participant TAE as Technical Analysis Engine
    participant FRE as Full Recommendation Engine

    Note over User,FRE: Dual-Path Processing: Fast Response + Background Enhancement

    %% News Event Arrives
    Note over ER: Breaking News: "AAPL beats EPS $2.46 vs $2.35"
    
    %% FAST PATH (1.2 seconds)
    ER->>ER: classify event (0.05s)
    ER->>SC: lookup scenario "AAPL_Q1_2025_BEAT_5%" (0.05s)
    SC-->>ISG: cached scenario found (confidence: 85%)
    ISG->>ISG: generate instant signal (0.01s)
    ISG->>WS: BUY signal ready (0.01s)
    WS->>User: "AAPL BUY - Earnings beat 4.7%, confidence 85%" (0.1s)
    
    Note over User: USER GETS SIGNAL IN 1.2 SECONDS
    
    %% BACKGROUND PATH (starts immediately, completes in 60s)
    par Background Processing
        ER->>DRE: full data reconciliation
        Note over DRE: Cross-reference multiple sources (15s)
        DRE->>NAE: validated news data
        Note over NAE: Sentiment analysis + entity extraction (20s)
        NAE->>FRE: sentiment score + entities
    and
        ER->>TAE: technical analysis request
        Note over TAE: RSI, MACD, volume analysis (15s)
        TAE->>FRE: technical indicators
    end
    
    FRE->>FRE: comprehensive analysis (15s)
    FRE->>WS: enhanced recommendation
    WS->>User: "AAPL BUY - Confidence upgraded to 92%, detailed analysis attached"
    
    Note over User: ENHANCED ANALYSIS IN 60 SECONDS

    %% Progressive Enhancement Example
    Note over User,FRE: User Experience Timeline
    Note over User: T+1.2s: "Quick! AAPL BUY based on earnings beat"
    Note over User: T+60s: "Confirmed: Strong fundamentals + technical breakout"
```

#### Real-World Example: Apple Earnings Processing

```mermaid
gantt
    title Apple Earnings Processing Timeline
    dateFormat X
    axisFormat %Ls
    
    section Fast Path
    News Detection     :0, 1000
    Event Classification :1000, 1050
    Cache Lookup       :1050, 1100
    Signal Generation  :1100, 1110
    User Notification  :1110, 1200
    
    section Background Path
    Data Reconciliation :1000, 16000
    Sentiment Analysis  :16000, 36000
    Technical Analysis  :16000, 31000
    Full Recommendation :36000, 51000
    Enhanced Delivery   :51000, 60000
    
    section User Experience
    Initial Signal     :1200, 1200
    Enhanced Analysis  :60000, 60000
```

#### Data Ingestion Service Foundation Architecture

The data ingestion service is built on a robust foundation consisting of two core components: the HttpClient for reliable API communication and the AbstractDataSource for connection management and health monitoring.

```mermaid
sequenceDiagram
    participant Client as Client Application
    participant ADS as AbstractDataSource
    participant HC as HttpClient
    participant API as External API
    participant HM as Health Monitor
    participant RM as Reconnection Manager

    Note over Client,RM: Data Ingestion Service Foundation Flow

    %% Initial Connection Setup
    Client->>ADS: connect()
    ADS->>ADS: setState(CONNECTING)
    ADS->>ADS: establishConnection()
    ADS->>HC: HTTP request to API
    
    alt Rate Limited Request
        HC->>HC: waitForToken()
        Note over HC: Rate limiter delays request
    end
    
    HC->>API: HTTP Request
    
    alt Successful Connection
        API-->>HC: 200 OK
        HC-->>ADS: Success Response
        ADS->>ADS: setState(CONNECTED)
        ADS->>ADS: setHealth(HEALTHY)
        ADS->>HM: startHealthMonitoring()
        ADS-->>Client: Connection Success
    else Connection Failure
        API-->>HC: 5xx Error
        HC->>HC: isRetryableError()
        alt Retryable Error
            HC->>HC: exponentialBackoff()
            HC->>API: Retry Request
        else Non-Retryable Error
            HC-->>ADS: Error Response
            ADS->>ADS: setState(FAILED)
            ADS->>ADS: setHealth(UNHEALTHY)
            alt Auto-Reconnect Enabled
                ADS->>RM: scheduleReconnection()
            end
            ADS-->>Client: Connection Failed
        end
    end

    %% Data Subscription Flow
    Client->>ADS: subscribe(['AAPL', 'GOOGL'])
    ADS->>ADS: updateSubscribedSymbols()
    ADS->>ADS: performSubscription()
    ADS->>HC: POST /subscribe
    HC->>API: Subscribe Request
    API-->>HC: Subscription Confirmed
    HC-->>ADS: Success
    
    %% Real-time Data Flow
    loop Real-time Data Stream
        API->>ADS: WebSocket/SSE Data
        ADS->>ADS: parseDataPoint()
        ADS->>ADS: updateMetrics()
        ADS->>Client: onData(dataPoint)
    end

    %% Health Monitoring Flow
    loop Health Check Interval
        HM->>ADS: performHealthCheck()
        ADS->>HC: GET /health
        HC->>API: Health Check Request
        alt Healthy Response
            API-->>HC: 200 OK
            HC-->>ADS: Healthy
            ADS->>ADS: setHealth(HEALTHY)
        else Unhealthy Response
            API-->>HC: Error/Timeout
            HC-->>ADS: Unhealthy
            ADS->>ADS: setHealth(DEGRADED)
            alt Multiple Failures
                ADS->>ADS: setHealth(UNHEALTHY)
                ADS->>RM: scheduleReconnection()
            end
        end
    end

    %% Reconnection Flow
    alt Connection Lost
        ADS->>ADS: handleConnectionError()
        ADS->>ADS: setState(FAILED)
        ADS->>RM: scheduleReconnection()
        
        loop Reconnection Attempts
            RM->>ADS: attemptReconnection()
            ADS->>ADS: setState(RECONNECTING)
            ADS->>ADS: connect()
            alt Reconnection Success
                ADS->>ADS: setState(CONNECTED)
                ADS->>ADS: resubscribeSymbols()
                RM->>RM: resetAttempts()
            else Reconnection Failed
                RM->>RM: incrementAttempts()
                alt Max Attempts Reached
                    ADS->>ADS: setState(FAILED)
                    RM->>RM: stopReconnection()
                else Continue Attempts
                    RM->>RM: exponentialBackoff()
                end
            end
        end
    end

    %% Graceful Shutdown
    Client->>ADS: disconnect()
    ADS->>HM: stopHealthMonitoring()
    ADS->>RM: stopReconnection()
    ADS->>ADS: performDisconnection()
    ADS->>ADS: setState(DISCONNECTED)
    ADS-->>Client: Disconnected
```

#### Component Interaction Flow

```mermaid
flowchart TD
    subgraph "Data Ingestion Foundation"
        subgraph "HttpClient Layer"
            A[HttpClient] --> B[Rate Limiter]
            A --> C[Retry Logic]
            A --> D[Circuit Breaker]
        end
        
        subgraph "AbstractDataSource Layer"
            E[Connection Manager] --> F[Health Monitor]
            E --> G[Subscription Manager]
            E --> H[Metrics Tracker]
            E --> I[Reconnection Manager]
        end
        
        subgraph "External APIs"
            J[Benzinga API]
            K[Alpha Vantage API]
            L[Financial Modeling Prep]
        end
    end
    
    %% Data Flow
    E --> A
    A --> J
    A --> K
    A --> L
    
    %% Response Flow
    J --> A
    K --> A
    L --> A
    A --> E
    
    %% Internal Monitoring
    F --> |Health Checks| A
    I --> |Reconnection| E
    H --> |Metrics| E
    
    %% State Management
    E --> |Connection State| M[DISCONNECTED/CONNECTING/CONNECTED/RECONNECTING/FAILED]
    F --> |Health Status| N[HEALTHY/DEGRADED/UNHEALTHY/DISCONNECTED]
    
    %% Error Handling
    C --> |Retry Failed| D
    D --> |Circuit Open| I
    I --> |Exponential Backoff| E
    
    style A fill:#e1f5fe
    style E fill:#f3e5f5
    style F fill:#fff3e0
    style I fill:#ffebee
```

#### Key Design Features

**Connection Management**:
- **State Machine**: Tracks connection lifecycle (DISCONNECTED → CONNECTING → CONNECTED → RECONNECTING → FAILED)
- **Timeout Handling**: Configurable connection timeouts with Promise.race pattern
- **Graceful Shutdown**: Proper cleanup of timers, connections, and subscriptions

**Reliability Features**:
- **Exponential Backoff**: Retry delays increase exponentially (1s, 2s, 4s, 8s...) with jitter
- **Circuit Breaker**: Prevents cascade failures by temporarily stopping requests to failed services
- **Rate Limiting**: Token bucket algorithm ensures API quota compliance
- **Health Monitoring**: Periodic health checks with automatic degradation detection

**Performance Optimizations**:
- **Connection Pooling**: Reuse HTTP connections for multiple requests
- **Parallel Processing**: Independent data sources operate concurrently
- **Metrics Tracking**: Real-time performance monitoring with uptime, throughput, and error rates
- **Smart Reconnection**: Automatic reconnection with maximum attempt limits

**Error Recovery**:
- **Automatic Failover**: Switch to backup data sources on primary failure
- **Graceful Degradation**: Continue operation with reduced functionality
- **Error Classification**: Distinguish between retryable and permanent errors
- **State Recovery**: Restore subscriptions after successful reconnection

#### Ingestion Method Selection Rationale

**Why Different Methods for Different Data Types?**

1. **WebSocket for Market Data**:
   - **Requirement**: Sub-second updates (Requirement 16.1)
   - **Data Characteristics**: High frequency, continuous changes
   - **API Support**: Benzinga and Alpha Vantage offer WebSocket feeds
   - **Benefits**: Lowest latency, server-push model, efficient bandwidth usage
   - **Challenges**: Connection stability, reconnection complexity

2. **Server-Sent Events (SSE) for News**:
   - **Requirement**: 5-second news processing (Requirement 1.2)
   - **Data Characteristics**: Event-driven, unpredictable timing
   - **API Support**: Benzinga News API supports SSE streams
   - **Benefits**: Real-time push notifications, HTTP-based (firewall friendly)
   - **Challenges**: Less reliable than WebSocket, limited browser support

3. **Webhook Subscriptions for Critical Events**:
   - **Requirement**: Immediate processing of breaking news
   - **Data Characteristics**: Low frequency, high impact events
   - **API Support**: Most financial APIs support webhook notifications
   - **Benefits**: Guaranteed delivery, immediate notification
   - **Challenges**: Requires public endpoint, security considerations

4. **Scheduled Polling for Predictable Events**:
   - **Requirement**: 2-minute earnings processing (Requirement 3.1)
   - **Data Characteristics**: Known timing, scheduled events
   - **API Support**: Universal HTTP API support
   - **Benefits**: Reliable, simple implementation, predictable load
   - **Challenges**: Higher latency, potential for missed updates

5. **Batch Processing for Reference Data**:
   - **Requirement**: Historical context (Requirement 7)
   - **Data Characteristics**: Large volume, infrequent changes
   - **API Support**: Standard REST APIs
   - **Benefits**: Efficient for large datasets, cost-effective
   - **Challenges**: Not real-time, requires scheduling

#### Implementation Strategy per API Provider

**Benzinga API**:
- **Real-time Quotes**: WebSocket connection (`wss://api.benzinga.com/api/v1/quotes`)
- **News Feed**: Server-Sent Events (`https://api.benzinga.com/api/v2/news/stream`)
- **Earnings Calendar**: HTTP polling with increased frequency during earnings season
- **Rate Limits**: 1000 requests/minute, managed by token bucket algorithm

**Alpha Vantage API**:
- **Real-time Data**: WebSocket for premium users, HTTP polling for free tier
- **Technical Indicators**: HTTP requests with 5-minute caching
- **Fundamental Data**: Daily batch updates
- **Rate Limits**: 5 requests/minute (free), 75 requests/minute (premium)

**Financial Modeling Prep API**:
- **Company Profiles**: Weekly batch updates
- **Financial Statements**: Quarterly updates after earnings
- **Economic Indicators**: Daily updates
- **Rate Limits**: 250 requests/day (free), 10,000 requests/day (premium)

### Data Reconciliation Engine

**Purpose**: Validate incoming data against existing context and resolve conflicts

**Design Choices and Justifications**:

**Conflict Detection Algorithm**:
- **Chosen**: Statistical deviation analysis with source weighting
- **Alternatives Considered**:
  - Simple majority voting: Rejected due to inability to handle systematic source bias
  - Machine learning anomaly detection: Rejected due to complexity and training data requirements
  - Rule-based validation: Rejected due to inability to adapt to new patterns
- **Justification**: Statistical approach provides interpretable results while adapting to changing market conditions

**Source Reliability Scoring**:
- **Chosen**: Dynamic scoring based on historical accuracy and response time
- **Calculation**: `reliability_score = 0.7 * accuracy_score + 0.3 * timeliness_score`
- **Alternatives Considered**:
  - Static source rankings: Rejected due to inability to adapt to changing source quality
  - User-defined weights: Rejected due to potential bias and maintenance overhead
- **Justification**: Dynamic scoring ensures the system adapts to changing source reliability over time

**Anomaly Detection Method**:
- **Chosen**: Z-score analysis with rolling window (30-day) for baseline calculation
- **Threshold**: Data points >3 standard deviations flagged for review
- **Alternatives Considered**:
  - Isolation Forest: Rejected due to computational overhead for real-time processing
  - LSTM-based anomaly detection: Rejected due to training complexity and latency
  - Fixed thresholds: Rejected due to inability to adapt to different volatility regimes
- **Justification**: Z-score provides fast, interpretable anomaly detection that adapts to market volatility

**Quarantine System Design**:
- **Chosen**: Temporary quarantine with exponential backoff for repeated violations
- **Process**: 1st violation = 5min quarantine, 2nd = 15min, 3rd = 1hour, etc.
- **Alternatives Considered**:
  - Permanent blacklisting: Rejected due to potential loss of valuable sources during temporary issues
  - Manual review only: Rejected due to scalability concerns
- **Justification**: Graduated response allows recovery from temporary issues while protecting against persistent bad actors

### Event Stream Processor

**Purpose**: Route and prioritize events based on market impact potential

**Priority Algorithm**:
- Market cap weighting (larger companies = higher priority)
- Volatility multiplier (more volatile stocks = higher priority)
- News source credibility scoring
- Time-sensitive event detection (earnings, FDA approvals)

**Processing Pipeline**:
1. Event classification and impact scoring
2. Dynamic queue management with priority lanes
3. Resource allocation based on system load
4. Parallel processing for independent events

### News Analysis Engine

**Purpose**: Extract sentiment, entities, and market implications from news content

**Design Choices and Justifications**:

**Sentiment Analysis Model Selection**:
- **Chosen**: Hybrid approach combining FinBERT for textual analysis + numeric sentiment scoring
- **Textual Analysis (FinBERT)**:
  - Processes: News articles, earnings call transcripts, guidance statements, analyst reports
  - Output: Sentiment score (-1 to +1) with entity-specific attribution
- **Numeric Sentiment Analysis**:
  - Processes: Earnings beats/misses, revenue growth, margin changes, guidance revisions
  - Algorithm: Standardized surprise scores weighted by historical market reactions
  - Formula: `numeric_sentiment = (actual - expected) / historical_std_dev * market_reaction_weight`
- **Dynamic Integration Strategy**: 
  - **Base Weights**: 60% textual, 40% numeric (adjusted dynamically)
  - **Weighting Factors**:
    - Data recency: Recent numeric data (earnings) gets higher weight
    - Data quality: Higher confidence data sources get increased weight
    - Event type: Earnings events favor numeric (70/30), guidance events favor textual (40/60)
    - Market conditions: High volatility periods favor textual sentiment
  - **Formula**: `weight_numeric = base_weight * recency_factor * quality_factor * event_factor * volatility_factor`
  - **Example**: During earnings season with fresh results, numeric weight might increase to 70-80%
- **Alternatives Considered**:
  - Text-only analysis: Rejected due to missing quantitative earnings surprises impact
  - Numeric-only analysis: Rejected due to missing forward-looking guidance sentiment
  - Separate processing: Rejected due to lack of holistic view
- **Justification**: Hybrid approach captures both quantitative surprises (earnings beats) and qualitative sentiment (management tone), providing comprehensive market sentiment assessment

**Entity Extraction Approach**:
- **Chosen**: Hybrid approach combining spaCy NER + custom financial entity recognition
- **Alternatives Considered**:
  - Pure spaCy NER: Rejected due to poor recognition of financial entities (tickers, financial terms)
  - Custom NER from scratch: Rejected due to development time and data requirements
  - OpenAI API: Rejected due to latency and cost concerns
- **Justification**: Hybrid approach achieves 95%+ accuracy on financial entities while maintaining sub-50ms processing time

**Event Classification Strategy**:
- **Chosen**: Multi-label classification using DistilBERT fine-tuned on financial news
- **Alternatives Considered**:
  - Rule-based classification: Rejected due to poor handling of nuanced language
  - Traditional ML (SVM, Random Forest): Rejected due to lower accuracy (75% vs 92%)
  - Zero-shot classification: Rejected due to inconsistent performance
- **Justification**: Fine-tuned DistilBERT provides 92% accuracy with 80ms inference time, crucial for real-time processing

**Impact Prediction Model**:
- **Chosen**: Ensemble of XGBoost + LSTM for price movement prediction
- **Alternatives Considered**:
  - Pure deep learning (LSTM/GRU): Rejected due to overfitting on limited data
  - Linear regression: Rejected due to inability to capture non-linear relationships
  - Pure XGBoost: Rejected due to poor handling of sequential patterns
- **Justification**: Ensemble approach combines XGBoost's feature importance with LSTM's sequence modeling, achieving 68% accuracy on 1-hour price direction

**Integrated Analysis Pipeline Architecture**:
1. **Data Classification**: Determine if input is textual, numeric, or mixed (10ms max)
2. **Textual Processing Branch**:
   - Preprocessing: Text cleaning, tokenization (100ms max)
   - Entity Extraction: Hybrid spaCy + custom model (50ms max)
   - Textual Sentiment: FinBERT inference (100ms max)
3. **Numeric Processing Branch** (parallel):
   - Numeric Extraction: Parse earnings data, financial metrics (20ms max)
   - Surprise Calculation: Compare actual vs expected values (30ms max)
   - Numeric Sentiment: Standardized scoring (20ms max)
4. **Integration Layer**:
   - Weight Calculation: Dynamic weighting based on data quality, recency, event type (5ms max)
   - Sentiment Fusion: Combine textual and numeric sentiment with calculated weights (10ms max)
   - Event Classification: DistilBERT multi-label on combined features (80ms max)
   - Impact Prediction: Ensemble model with both data types (70ms max)
5. **Total Pipeline Time**: <400ms per data point (parallel processing)

### Scenario Cache Manager

**Purpose**: Pre-compute analysis for predictable market events to achieve sub-second response times for common scenarios

**Market Timing Context**: 
- HFT algorithms respond in 1-10ms (unbeatable with our architecture)
- Professional platforms respond in 100ms-1s 
- Retail platforms respond in 30-300 seconds
- **Our target**: <6 seconds total (5-50x faster than retail competition)

**3-Tier Response Strategy**:

**Tier 1: Instant Signal (1.2s total)**
- **News Detection** (1.0s): SSE/WebSocket parsing and entity extraction
- **Scenario Matching** (0.05s): Cached scenario lookup and validation
- **Signal Generation** (0.01s): Pre-computed recommendation retrieval
- **User Notification** (0.1s): WebSocket delivery to client
- **Coverage**: 80% of earnings scenarios with 75-80% accuracy
- **Validation**: Basic checks only (source reliability, scenario match, no conflicts)
- **Example**: "AAPL BUY - Earnings beat 3.8%, confidence 85%" (no full analysis)

**Tier 2: Enhanced Analysis (3s total)**
- **Pattern Matching** (1s): Historical similarity analysis
- **Multi-factor Analysis** (1.5s): Technical + sentiment + fundamental
- **Confidence Refinement** (0.5s): Cross-validation and uncertainty quantification
- **Coverage**: 95% of market events with 85-90% accuracy
- **Example**: "AAPL BUY - Strong earnings beat + positive guidance + technical breakout"

**Tier 3: Full Analysis (6s maximum)**
- **Complete AI Pipeline** (4s): Full NLP, technical analysis, sector impact
- **Cross-source Reconciliation** (1s): Multi-source validation and conflict resolution
- **Comprehensive Reasoning** (1s): Detailed explanation and alternative scenarios
- **Coverage**: 100% of events with 90-95% accuracy
- **Example**: Full report with detailed reasoning, risk factors, and price targets

**Trade-off Philosophy**: Better to be 80% right in 1 second than 90% right in 60 seconds for retail trading

**Design Choices and Justifications**:

**Caching Architecture**:
- **Chosen**: Redis-based distributed cache with hierarchical key structure
- **Key Pattern**: `scenario:{symbol}:{event_type}:{scenario_variant}:{timestamp}`
- **Alternatives Considered**:
  - In-memory caching: Rejected due to scalability and persistence concerns
  - Database-based caching: Rejected due to latency requirements (<1ms access)
  - File-based caching: Rejected due to concurrent access complexity
- **Justification**: Redis provides sub-millisecond access times with built-in expiration and clustering support

**Pre-computation Strategy**:
- **Chosen**: Event-driven pre-computation with market-timing optimization
- **Speed-Optimized Triggers**: 
  - **T-24h**: Basic scenario setup (beat/miss/inline for earnings)
  - **T-1h**: Intensive pre-computation with current market context
  - **T-15min**: Final scenario refinement with pre-market indicators
  - **Real-time**: Instant matching against cached scenarios
- **Market Event Prioritization**:
  - **Tier 1**: Large-cap earnings (>$50B market cap) - Full pre-computation
  - **Tier 2**: Mid-cap earnings ($5-50B) - Pattern-based scenarios  
  - **Tier 3**: Small-cap earnings (<$5B) - Template-based responses
- **Competitive Advantage**: 
  - **1-second response** for 80% of earnings scenarios (vs 30-300s retail average)
  - **3-second response** for 95% of market events
  - **6-second maximum** for novel events
- **Alternatives Considered**:
  - Continuous pre-computation: Rejected due to resource waste
  - On-demand computation: Rejected due to latency requirements (cannot beat retail by 5-50x)
  - Scheduled batch processing: Rejected due to inability to handle dynamic events
- **Justification**: Market-timing optimization enables retail market dominance through speed advantage

**Scenario Coverage Decision**:
- **Chosen**: Focus on high-probability, high-impact scenarios
- **Coverage**: 
  - Earnings (beat/miss/inline): 85% of scenarios
  - Guidance changes: 10% of scenarios
  - Technical breakouts: 5% of scenarios
- **Alternatives Considered**:
  - Comprehensive scenario coverage: Rejected due to storage and computation costs
  - Only earnings scenarios: Rejected due to missed opportunities in other events
- **Justification**: Pareto principle - 85% of trading opportunities come from earnings-related events

**Cache Invalidation Strategy**:
- **Chosen**: Multi-tier invalidation with different triggers
- **Tiers**:
  - Immediate: Market-moving news contradicting scenario assumptions
  - Scheduled: Time-based expiration (4 hours for earnings, 24 hours for technical)
  - Performance-based: Scenarios with <50% accuracy over 30 days
- **Alternatives Considered**:
  - Time-only invalidation: Rejected due to inability to handle breaking news
  - Manual invalidation: Rejected due to scalability concerns
  - Never invalidate: Rejected due to stale data risks
- **Justification**: Multi-tier approach balances data freshness with system performance

### Recommendation Engine

**Purpose**: Generate buy/sell/hold recommendations with confidence scores

**Design Choices and Justifications**:

**Weighting Framework Selection**:
- **Chosen**: Dynamic weighting based on market conditions and data availability
- **Base Weights**: Technical (30%), Sentiment (40%), Fundamental (20%), Historical (10%)
- **Alternatives Considered**:
  - Equal weighting: Rejected due to poor performance during earnings seasons
  - Machine learning weight optimization: Rejected due to overfitting and interpretability concerns
  - User-configurable weights: Rejected due to complexity and potential misuse
- **Justification**: Research shows sentiment analysis provides highest predictive power for short-term movements, while technical analysis provides stability

**Technical Analysis Indicators**:
- **Chosen**: RSI (14-period), MACD (12,26,9), SMA (20,50), Bollinger Bands (20,2)
- **Alternatives Considered**:
  - More complex indicators (Ichimoku, Elliott Wave): Rejected due to computational complexity
  - Fewer indicators: Rejected due to reduced signal reliability
  - Custom indicators: Rejected due to lack of established validation
- **Justification**: Selected indicators provide complementary signals (momentum, trend, volatility) with proven effectiveness

**Confidence Scoring Algorithm**:
- **Chosen**: Multi-factor confidence calculation
- **Formula**: `confidence = 0.4 * data_quality + 0.3 * model_agreement + 0.3 * historical_accuracy`
- **Components**:
  - Data Quality: Completeness and recency of input data
  - Model Agreement: Consensus across different analysis methods
  - Historical Accuracy: Past performance of similar recommendations
- **Alternatives Considered**:
  - Single confidence metric: Rejected due to lack of granularity
  - Bayesian confidence intervals: Rejected due to computational complexity
  - User feedback-based confidence: Rejected due to potential bias
- **Justification**: Multi-factor approach provides interpretable confidence while capturing different uncertainty sources

**Decision Threshold Calibration**:
- **BUY Threshold**: Confidence >0.7 AND positive signal strength >0.6
- **SELL Threshold**: Confidence >0.7 AND negative signal strength >0.6
- **HOLD**: All other conditions
- **Alternatives Considered**:
  - Fixed thresholds: Rejected due to inability to adapt to market volatility
  - Machine learning threshold optimization: Rejected due to overfitting risk
  - User-defined thresholds: Rejected due to complexity
- **Justification**: Conservative thresholds reduce false signals while maintaining responsiveness to strong opportunities

### Future Enhancement: Pre-Earnings Momentum Detection

**Market Pattern Recognition** (Post-MVP Enhancement):
- **Observation**: Stocks often move 2-4% in the 10 days before earnings based on expectation building
- **Pattern**: T-10 days → analyst revisions → T-7 supply chain news → T-5 positioning → T-3 options activity → T-0 earnings
- **Opportunity**: Detect and position before institutional momentum, not just react to earnings

**Implementation Strategy** (Future):
```typescript
interface PreEarningsPattern {
  symbol: string;
  earningsDate: Date;
  historicalPattern: {
    "T-10": { avgMove: number, probability: number },
    "T-7":  { avgMove: number, probability: number },
    "T-5":  { avgMove: number, probability: number },
    "T-3":  { avgMove: number, probability: number }
  };
  triggers: {
    analystUpgrades: boolean,
    supplyChainNews: boolean,
    optionsActivity: boolean,
    sectorMomentum: boolean
  };
}
```

**Value Proposition**: 
- **Current System**: React to earnings in 1-6 seconds (beat retail by 5-50x)
- **Future Enhancement**: Position before earnings momentum (beat retail by timing)
- **Combined Alpha**: Pre-earnings positioning + fastest earnings reaction

## Data Models

### Stock Entity
```typescript
interface Stock {
  symbol: string;
  companyName: string;
  sector: string;
  marketCap: number;
  avgVolume: number;
  volatility: number;
  lastUpdated: Date;
}
```

### Recommendation
```typescript
interface Recommendation {
  id: string;
  symbol: string;
  recommendation: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  reasoning: ReasoningDetail[];
  timestamp: Date;
  expiresAt: Date;
  factors: {
    technical: TechnicalFactors;
    sentiment: SentimentFactors;
    fundamental: FundamentalFactors;
  };
}
```

### Stream Event
```typescript
interface StreamEvent {
  id: string;
  timestamp: Date;
  type: 'data_ingestion' | 'analysis' | 'recommendation_change' | 'conflict_detected';
  symbol: string;
  description: string;
  details: any;
  priority: number;
}
```

### Chat Context
```typescript
interface ChatContext {
  sessionId: string;
  symbol: string;
  relatedEvents: string[];
  currentRecommendation: Recommendation;
  conversationHistory: ChatMessage[];
}
```

## Error Handling

### Data Source Failures
- **Circuit Breaker Pattern**: Prevent cascade failures
- **Graceful Degradation**: Continue with available sources
- **Automatic Failover**: Switch to backup data providers
- **Alert System**: Notify administrators of persistent failures

### Processing Errors
- **Retry Logic**: Exponential backoff for transient errors
- **Dead Letter Queue**: Capture failed events for analysis
- **Partial Processing**: Continue with available data when possible
- **Error Propagation**: Clear error messaging to end users

### Performance Degradation
- **Load Shedding**: Drop low-priority requests under high load
- **Caching Fallback**: Serve cached recommendations when processing is slow
- **Resource Scaling**: Auto-scale processing capacity
- **User Notification**: Inform users of delays with estimated recovery time



### Benzinga Integration API
```typescript
interface BenzingaNewsEvent {
  symbol: string;
  title: string;
  content: string;
  publishedAt: string;
  source: 'benzinga';
  eventType: 'earnings' | 'guidance' | 'news';
  metrics?: {
    actualEPS?: number;
    expectedEPS?: number;
    actualRevenue?: number;
    expectedRevenue?: number;
  };
}
```

### Scenario Cache API
```typescript
interface CachedScenario {
  scenarioId: string;
  symbol: 'AAPL';
  eventType: 'earnings_beat' | 'earnings_miss' | 'earnings_inline';
  recommendation: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  reasoning: string;
  expiresAt: string;
  metadata: {
    historicalAccuracy: number;
    sampleSize: number;
  };
}

// Cache Lookup
interface ScenarioCacheLookup {
  key: string;                         // "scenario:AAPL:earnings_beat_5%"
  ttl: number;                         // Time to live in seconds
}
```

---

# PHASE 2: Comprehensive Analysis APIs (6-Second Enhanced Signals)
**Customer Experience**: "After getting the instant signal, I want detailed analysis within 6 seconds"

## Phase 2 WebSocket API Extensions

### Enhanced Analysis Message
```typescript
interface EnhancedAnalysisMessage {
  type: 'enhanced_analysis';
  data: {
    symbol: 'AAPL';
    recommendation: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;                // Updated confidence (usually higher)
    reasoning: {
      summary: string;                 // "Strong earnings + bullish sentiment + technical breakout"
      factors: {
        earnings: {
          actual: number;
          expected: number;
          surprise: number;
          impact: 'positive' | 'negative' | 'neutral';
        };
        sentiment: {
          score: number;               // -1.0 to 1.0
          confidence: number;
          sources: string[];
        };
        technical: {
          rsi: number;
          macd: 'bullish' | 'bearish' | 'neutral';
          support: number;
          resistance: number;
          trend: 'uptrend' | 'downtrend' | 'sideways';
        };
      };
    };
    timestamp: number;
    tier: 'tier2';                     // 6-second comprehensive analysis
    processingTime: number;
  };
  metadata: {
    dataQuality: number;               // 0.0 - 1.0
    sourcesUsed: string[];
    reconciliationStatus: 'validated' | 'conflicts_resolved' | 'single_source';
  };
}
```

### Analysis Progress Message
```typescript
interface AnalysisProgressMessage {
  type: 'analysis_progress';
  data: {
    symbol: 'AAPL';
    stage: 'reconciliation' | 'sentiment' | 'technical' | 'finalizing';
    progress: number;                  // 0.0 - 1.0
    message: string;                   // "Analyzing technical indicators..."
    estimatedCompletion: number;       // Seconds remaining
    timestamp: number;
  };
}
```

## Phase 2 Internal APIs

### Data Reconciliation API
```typescript
interface ReconciliationRequest {
  symbol: string;
  eventType: string;
  sources: DataPoint[];
}

interface ReconciliationResult {
  symbol: string;
  reconciledData: {
    earnings?: {
      actualEPS: number;
      expectedEPS: number;
      confidence: number;
      sources: string[];
    };
    price?: {
      current: number;
      change: number;
      confidence: number;
      sources: string[];
    };
  };
  conflicts: ConflictReport[];
  reliability: {
    overall: number;
    bySource: Record<string, number>;
  };
}

interface ConflictReport {
  field: string;
  values: Array<{
    value: any;
    source: string;
    confidence: number;
  }>;
  resolution: 'most_reliable' | 'average' | 'manual_review';
  resolvedValue: any;
}
```

### Sentiment Analysis API
```typescript
interface SentimentAnalysisRequest {
  text: string;
  symbol: string;
  eventType: string;
}

interface SentimentAnalysisResult {
  sentiment: {
    score: number;                     // -1.0 (very negative) to 1.0 (very positive)
    confidence: number;                // 0.0 - 1.0
    magnitude: number;                 // 0.0 - 1.0 (strength of sentiment)
  };
  entities: Array<{
    text: string;
    type: 'company' | 'person' | 'financial_metric' | 'product';
    sentiment: number;
    relevance: number;
  }>;
  keywords: string[];
  processingTime: number;
}
```

### Technical Analysis API
```typescript
interface TechnicalAnalysisRequest {
  symbol: string;
  timeframe: '1m' | '5m' | '15m' | '1h' | '1d';
  indicators: ('rsi' | 'macd' | 'sma' | 'bollinger')[];
}

interface TechnicalAnalysisResult {
  symbol: string;
  timestamp: number;
  indicators: {
    rsi?: {
      value: number;
      signal: 'overbought' | 'oversold' | 'neutral';
    };
    macd?: {
      macd: number;
      signal: number;
      histogram: number;
      trend: 'bullish' | 'bearish' | 'neutral';
    };
    sma?: {
      sma20: number;
      sma50: number;
      position: 'above' | 'below' | 'crossing';
    };
    bollinger?: {
      upper: number;
      middle: number;
      lower: number;
      position: 'above_upper' | 'below_lower' | 'within_bands';
    };
  };
  overall: {
    signal: 'bullish' | 'bearish' | 'neutral';
    strength: number;                  // 0.0 - 1.0
  };
}
```

---

# PHASE 3: Interactive Chat APIs
**Customer Experience**: "I want to ask questions about the signals and get intelligent answers"

## Phase 3 WebSocket API Extensions (Bidirectional)

### Chat Message (Client → Server)
```typescript
interface ChatMessageFromClient {
  type: 'chat_message';
  data: {
    message: string;                   // "Why is the confidence so high?"
    context?: {
      symbol: string;                  // "AAPL"
      signalId?: string;               // Reference to specific signal
      timestamp?: number;              // When user is asking about
    };
    sessionId: string;
    userId: string;
  };
  timestamp: number;
}
```

### Chat Response (Server → Client)
```typescript
interface ChatResponseMessage {
  type: 'chat_response';
  data: {
    message: string;                   // AI-generated response
    context: {
      symbol: string;
      signalId?: string;
      supportingData?: {
        earnings?: any;
        sentiment?: any;
        technical?: any;
      };
    };
    suggestions?: string[];            // Follow-up question suggestions
    confidence: number;                // Confidence in the response
    sessionId: string;
  };
  timestamp: number;
}
```

### Live Stream Event (Server → Client)
```typescript
interface LiveStreamEvent {
  type: 'live_stream';
  data: {
    event: 'news_detected' | 'analysis_started' | 'signal_generated' | 'reconciliation_complete';
    symbol: 'AAPL';
    description: string;               // "AAPL earnings news detected from Benzinga"
    details?: {
      source?: string;
      processingTime?: number;
      confidence?: number;
    };
    timestamp: number;
    clickable: boolean;                // Can user click to ask questions?
    eventId: string;                   // For referencing in chat
  };
}
```

## Phase 3 Internal APIs

### Chat Service API
```typescript
interface ChatRequest {
  message: string;
  context: {
    symbol: string;
    recentSignals: InstantSignalMessage[];
    recentAnalysis: EnhancedAnalysisMessage[];
    userHistory: ChatMessage[];
  };
  userId: string;
  sessionId: string;
}

interface ChatResponse {
  message: string;
  confidence: number;
  supportingData: any;
  suggestions: string[];
  processingTime: number;
}
```

### Natural Language Processing API
```typescript
interface NLPRequest {
  text: string;
  context: {
    domain: 'trading' | 'general';
    symbols: string[];
    recentEvents: any[];
  };
}

interface NLPResult {
  intent: {
    type: 'question' | 'request' | 'clarification';
    category: 'why' | 'what_if' | 'how' | 'when' | 'performance';
    confidence: number;
  };
  entities: Array<{
    text: string;
    type: 'stock' | 'metric' | 'timeframe' | 'action';
    value: any;
  }>;
  sentiment: number;
}
```

---

# PHASE 4: Production Scale APIs (Multi-User, Multi-Stock)
**Customer Experience**: "I want to monitor my watchlist and share with my team"

## Phase 4 REST API Endpoints

### User Management
```typescript
// POST /api/v1/auth/register
interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface RegisterResponse {
  userId: string;
  token: string;
  expiresAt: string;
}

// POST /api/v1/auth/login
interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  userId: string;
  token: string;
  expiresAt: string;
  profile: UserProfile;
}

// GET /api/v1/users/profile
interface UserProfile {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  watchlist: string[];
  preferences: {
    riskTolerance: 'low' | 'medium' | 'high';
    sectors: string[];
    alertThresholds: {
      confidence: number;
      priceChange: number;
    };
  };
  subscription: {
    plan: 'free' | 'pro' | 'enterprise';
    expiresAt: string;
  };
}
```

### Watchlist Management
```typescript
// GET /api/v1/watchlist
interface WatchlistResponse {
  symbols: string[];
  focusStocks: string[];              // User's top priority stocks
  lastUpdated: string;
}

// POST /api/v1/watchlist
interface AddToWatchlistRequest {
  symbols: string[];
  priority?: 'focus' | 'general';
}

// DELETE /api/v1/watchlist/{symbol}
interface RemoveFromWatchlistResponse {
  removed: string;
  remainingSymbols: string[];
}
```

### Alert Configuration
```typescript
// GET /api/v1/alerts/config
interface AlertConfigResponse {
  userId: string;
  globalSettings: {
    enabled: boolean;
    confidenceThreshold: number;      // 0.0 - 1.0
    priceChangeThreshold: number;     // 0.0 - 1.0
  };
  stockSpecific: Record<string, {
    enabled: boolean;
    confidenceThreshold: number;
    priceChangeThreshold: number;
    notificationMethods: ('websocket' | 'email' | 'sms')[];
  }>;
}

// PUT /api/v1/alerts/config
interface UpdateAlertConfigRequest {
  globalSettings?: {
    enabled: boolean;
    confidenceThreshold: number;
    priceChangeThreshold: number;
  };
  stockSpecific?: Record<string, {
    enabled: boolean;
    confidenceThreshold: number;
    priceChangeThreshold: number;
    notificationMethods: ('websocket' | 'email' | 'sms')[];
  }>;
}
```

### Performance Tracking
```typescript
// GET /api/v1/performance/summary
interface PerformanceSummaryResponse {
  userId: string;
  timeframe: '1d' | '7d' | '30d' | '90d';
  metrics: {
    totalRecommendations: number;
    accuracy: {
      overall: number;
      byStock: Record<string, number>;
      byType: Record<'BUY' | 'SELL' | 'HOLD', number>;
    };
    returns: {
      total: number;
      average: number;
      best: number;
      worst: number;
    };
    timing: {
      averageResponseTime: number;
      cacheHitRate: number;
    };
  };
}

// GET /api/v1/performance/recommendations
interface RecommendationHistoryResponse {
  recommendations: Array<{
    id: string;
    symbol: string;
    recommendation: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reasoning: string;
    timestamp: string;
    performance?: {
      priceAtSignal: number;
      priceAfter1h?: number;
      priceAfter24h?: number;
      return1h?: number;
      return24h?: number;
    };
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}
```

## Phase 4 WebSocket API Extensions

### User Subscription Management
```typescript
interface SubscriptionMessage {
  type: 'subscribe' | 'unsubscribe';
  data: {
    symbols: string[];
    eventTypes: ('instant_signal' | 'enhanced_analysis' | 'live_stream' | 'chat_response')[];
    filters?: {
      confidenceThreshold: number;
      priceChangeThreshold: number;
    };
  };
  userId: string;
  timestamp: number;
}
```

### Multi-Stock Signal Message
```typescript
interface MultiStockSignalMessage {
  type: 'instant_signal';
  data: {
    symbol: string;                    // Any stock in user's watchlist
    recommendation: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reasoning: string;
    priority: 'focus' | 'general';     // Based on user's focus stocks
    timestamp: number;
    tier: 'tier1' | 'tier2' | 'tier3';
    processingTime: number;
  };
  metadata: {
    userId: string;                    // Personalized for this user
    cacheHit: boolean;
    scenarioId: string;
    source: string;
  };
}
```

### Alert Notification Message
```typescript
interface AlertNotificationMessage {
  type: 'alert_notification';
  data: {
    alertId: string;
    symbol: string;
    trigger: 'confidence_threshold' | 'price_change' | 'custom';
    message: string;                   // "AAPL signal exceeds your confidence threshold"
    signal: InstantSignalMessage;      // The signal that triggered the alert
    urgency: 'low' | 'medium' | 'high';
    timestamp: number;
  };
  userId: string;
}
```

## Phase 4 Admin APIs

### System Monitoring
```typescript
// GET /api/v1/admin/metrics
interface SystemMetricsResponse {
  performance: {
    averageResponseTime: {
      tier1: number;                   // <1s target
      tier2: number;                   // <6s target
    };
    throughput: {
      messagesPerSecond: number;
      usersOnline: number;
      stocksMonitored: number;
    };
    accuracy: {
      overall: number;
      byStock: Record<string, number>;
      recentTrend: 'improving' | 'stable' | 'declining';
    };
  };
  infrastructure: {
    cacheHitRate: number;
    databaseLatency: number;
    websocketConnections: number;
    errorRate: number;
  };
  business: {
    activeUsers: number;
    signalsGenerated: number;
    chatInteractions: number;
    userEngagement: number;
  };
}
```

---

## API Security and Authentication

### Authentication Flow
```typescript
// JWT Token Structure
interface JWTPayload {
  userId: string;
  email: string;
  plan: 'free' | 'pro' | 'enterprise';
  permissions: string[];
  iat: number;                         // Issued at
  exp: number;                         // Expires at
}

// WebSocket Authentication
interface WebSocketAuthMessage {
  type: 'auth';
  data: {
    token: string;                     // JWT token
  };
}

interface WebSocketAuthResponse {
  type: 'auth_response';
  data: {
    status: 'success' | 'error';
    userId?: string;
    error?: string;
  };
}
```

### Rate Limiting
```typescript
interface RateLimitConfig {
  websocket: {
    connectionsPerUser: 3;
    messagesPerMinute: 100;
  };
  restApi: {
    requestsPerMinute: 1000;
    requestsPerHour: 10000;
  };
  chat: {
    messagesPerMinute: 20;
    messagesPerHour: 200;
  };
}
```

---

## API Evolution Strategy

### Version Management
- **Phase 1**: `/ws` (no versioning, single endpoint)
- **Phase 2**: `/ws` (backward compatible extensions)
- **Phase 3**: `/ws` (backward compatible extensions)
- **Phase 4**: `/api/v1/` (REST) + `/ws/v1/` (WebSocket versioning)

### Backward Compatibility
- All message types include `type` field for routing
- New fields added as optional
- Deprecated fields marked but not removed
- Client libraries handle version negotiation

### Error Handling
```typescript
interface ErrorMessage {
  type: 'error';
  data: {
    code: string;                      // 'RATE_LIMIT_EXCEEDED', 'INVALID_SYMBOL'
    message: string;                   // Human-readable error
    details?: any;                     // Additional error context
    retryAfter?: number;               // Seconds to wait before retry
  };
  timestamp: number;
}
```

This phase-based API organization ensures each implementation phase has clear, focused API requirements that directly support the customer experience goals.

## Testing Strategy

### Unit Testing
- **Data Processing Logic**: Validate reconciliation algorithms
- **Recommendation Engine**: Test decision logic with known scenarios
- **NLP Pipeline**: Verify sentiment analysis accuracy
- **Caching Logic**: Ensure proper cache invalidation

### Integration Testing
- **API Integration**: Test all external data source connections
- **Database Operations**: Verify data persistence and retrieval
- **WebSocket Communication**: Test real-time data streaming
- **End-to-End Workflows**: Complete user scenarios

### Performance Testing
- **Load Testing**: Simulate high-frequency data ingestion
- **Stress Testing**: Test system behavior under extreme load
- **Latency Testing**: Measure response times for critical paths
- **Scalability Testing**: Verify auto-scaling capabilities

### Accuracy Testing
- **Backtesting**: Historical data validation of recommendations
- **A/B Testing**: Compare different recommendation algorithms
- **Sentiment Validation**: Manual verification of news analysis
- **Reconciliation Testing**: Verify data conflict resolution accuracy
## API Specifications

### Domain: stocks.adaptors.ai

This section provides comprehensive API specifications for all phases, organized by the dual-connection architecture: Server-Sent Events for live streaming and AppSync for interactive chat.

### API Endpoint Structure

#### Phase 1-2 Endpoints (SSE Live Stream Only)
```
Live Stream: https://stocks.adaptors.ai/stream/aapl
Health Check: https://stocks.adaptors.ai/health
Status: https://stocks.adaptors.ai/status
```

#### Phase 3+ Endpoints (SSE + AppSync Chat)
```
Live Stream: https://stocks.adaptors.ai/stream/aapl (unchanged)
Chat GraphQL: https://[appsync-id].appsync-api.us-east-1.amazonaws.com/graphql
Chat WebSocket: wss://[appsync-id].appsync-realtime-api.us-east-1.amazonaws.com/graphql
REST API Base: https://stocks.adaptors.ai/api/v1

Authentication:
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh

User Management:
GET /api/v1/user/profile
PUT /api/v1/user/profile
GET /api/v1/user/watchlist
POST /api/v1/user/watchlist
DELETE /api/v1/user/watchlist/{symbol}

Recommendations:
GET /api/v1/recommendations
GET /api/v1/recommendations/{symbol}
GET /api/v1/recommendations/history

System:
GET /api/v1/health
GET /api/v1/status
GET /api/v1/metrics
```

### SSL/TLS Configuration
- All endpoints use HTTPS/WSS (TLS 1.3)
- SSL certificate for *.adaptors.ai domain
- Automatic HTTP to HTTPS redirect
- HSTS headers for security

### CORS Configuration
```typescript
// CORS settings for stocks.adaptors.ai
const corsOptions = {
  origin: [
    'https://stocks.adaptors.ai',
    'https://www.stocks.adaptors.ai',
    'http://localhost:3000', // Development only
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};
```

---

## Server-Sent Events API (Live Stream)

The primary interface for real-time stock signal delivery. SSE provides reliable, auto-reconnecting unidirectional communication optimized for high-frequency updates.

#### Phase 1: Server-Sent Events Live Stream (MVP)
*Simple server-to-client streaming for instant AAPL signals using SSE*

```typescript
// Phase 1: Server-Sent Events Connection
const eventSource = new EventSource('https://stocks.adaptors.ai/stream/aapl');

// Phase 1: SSE Message Handler
eventSource.onmessage = (event) => {
  const message = JSON.parse(event.data);
  handleLiveStreamMessage(message);
};

eventSource.onerror = (error) => {
  console.log('SSE connection lost, browser will auto-reconnect');
};

// Phase 1: Connection Status Events
interface Phase1StatusEvent {
  type: 'status';
  data: {
    status: 'monitoring' | 'processing' | 'idle';
    symbol: 'AAPL';
    message: string; // "Monitoring AAPL for breaking news..."
    timestamp: number;
  };
}

// Phase 1: Instant Signal (Server → Client via SSE)
interface Phase1InstantSignal {
  type: 'instant_signal';
  data: {
    symbol: 'AAPL'; // Fixed to AAPL only
    signal: 'BUY' | 'SELL' | 'HOLD';
    confidence: number; // 0.0 - 1.0
    reason: string; // Simple reason: "Earnings beat 4.7%"
    timestamp: number;
  };
  metadata: {
    processingTime: number; // Target: <1200ms
    cacheHit: boolean;
    tier: 'tier1';
  };
}

// Phase 1: SSE Server Implementation
app.get('/stream/aapl', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });
  
  // Send initial status
  res.write(`data: ${JSON.stringify({
    type: 'status',
    data: { status: 'monitoring', symbol: 'AAPL', message: 'Monitoring AAPL...', timestamp: Date.now() }
  })}\n\n`);
  
  // Store connection for broadcasting
  sseConnections.add(res);
});
```

#### Phase 2: Enhanced SSE Analysis (Comprehensive Path)
*Adds 6-second comprehensive analysis to existing SSE stream*

```typescript
// Phase 2: Same SSE connection, additional message types
eventSource.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'instant_signal':
      showInstantSignal(message);
      break;
    case 'comprehensive_analysis':
      showComprehensiveAnalysis(message);
      break;
    case 'status':
      updateStatus(message);
      break;
  }
};

// Phase 2: Comprehensive Analysis (Server → Client via SSE)
interface Phase2ComprehensiveAnalysis {
  type: 'comprehensive_analysis';
  data: {
    symbol: 'AAPL';
    signal: 'BUY' | 'SELL' | 'HOLD';
    confidence: number; // Often upgraded from instant signal
    reasoning: {
      earnings?: {
        actual: number;
        expected: number;
        surprise: number;
      };
      sentiment: {
        score: number; // -1.0 to 1.0
        summary: string;
      };
      technical: {
        rsi: number;
        trend: 'bullish' | 'bearish' | 'neutral';
        support: number;
        resistance: number;
      };
    };
    priceTarget?: number;
    riskLevel: 'low' | 'medium' | 'high';
  };
  metadata: {
    processingTime: number; // Target: <6000ms
    tier: 'tier3';
    timestamp: number;
    previousSignalId?: string; // Links to instant signal
  };
}

// Phase 2: Dual-Path SSE Flow
// T+1s: SSE sends instant_signal
// T+6s: SSE sends comprehensive_analysis
// Same connection, progressive enhancement
```

#### Phase 3: Dual-Connection Architecture (SSE + AppSync)
*Adds interactive chat via separate AppSync WebSocket connection*

```typescript
// Phase 3: SSE Live Stream (Left Panel - Unchanged)
const liveStream = new EventSource('https://stocks.adaptors.ai/stream/aapl');
liveStream.onmessage = (event) => {
  const signal = JSON.parse(event.data);
  updateLiveStreamPanel(signal); // Left side of UI
};

// Phase 3: AppSync Chat (Right Panel - New)
import { generateClient } from 'aws-amplify/api';
import { subscriptions, mutations } from './graphql';

const client = generateClient();

// GraphQL Subscription for chat responses
const chatSubscription = client.graphql({
  query: subscriptions.onChatResponse,
  variables: { userId: 'user123' }
}).subscribe({
  next: (response) => {
    updateChatPanel(response.data); // Right side of UI
  }
});

// Send chat message via GraphQL mutation
const sendChatMessage = async (message: string) => {
  await client.graphql({
    query: mutations.sendChatMessage,
    variables: {
      input: {
        message,
        context: {
          symbol: 'AAPL',
          signalId: getCurrentSignalId()
        }
      }
    }
  });
};

// Phase 3: AppSync GraphQL Schema
type ChatMessage {
  id: ID!
  userId: String!
  message: String!
  response: String
  context: ChatContext
  timestamp: AWSDateTime!
}

type ChatContext {
  symbol: String
  signalId: String
}

type Mutation {
  sendChatMessage(input: ChatMessageInput!): ChatMessage
}

type Subscription {
  onChatResponse(userId: String!): ChatMessage
    @aws_subscribe(mutations: ["sendChatMessage"])
}

input ChatMessageInput {
  message: String!
  context: ChatContextInput
}

input ChatContextInput {
  symbol: String
  signalId: String
}

// Phase 3: DynamoDB Chat Storage
interface ChatMessageRecord {
  PK: string;          // "USER#user123"
  SK: string;          // "MSG#timestamp"
  userId: string;
  message: string;
  response?: string;
  context?: {
    symbol: string;
    signalId: string;
  };
  timestamp: number;
  ttl: number;         // Auto-delete after 30 days
}
```

---

## REST API Specifications (Phase 4+)

### Authentication Endpoints

#### Login
```typescript
POST /api/v1/auth/login
Content-Type: application/json

Request:
{
  "email": "user@adaptors.ai",
  "password": "securepassword"
}

Response:
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600,
  "user": {
    "id": "user_123",
    "email": "user@adaptors.ai",
    "plan": "professional"
  }
}
```

#### User Profile
```typescript
GET /api/v1/user/profile
Authorization: Bearer <token>

Response:
{
  "userId": "user_123",
  "email": "user@adaptors.ai",
  "watchlist": ["AAPL", "GOOGL", "MSFT"],
  "preferences": {
    "riskTolerance": "medium",
    "sectors": ["technology", "healthcare"],
    "alertThresholds": {
      "confidence": 0.8,
      "priceChange": 0.05
    },
    "focusStocks": ["AAPL", "GOOGL"]
  },
  "subscription": {
    "plan": "professional",
    "expiresAt": "2025-12-31T23:59:59Z"
  }
}
```

### Watchlist Management
```typescript
// Add stock to watchlist
POST /api/v1/user/watchlist
Authorization: Bearer <token>
Content-Type: application/json

Request:
{
  "symbol": "TSLA",
  "priority": "focus" // "focus" or "general"
}

Response:
{
  "success": true,
  "watchlist": ["AAPL", "GOOGL", "MSFT", "TSLA"]
}

// Remove stock from watchlist
DELETE /api/v1/user/watchlist/TSLA
Authorization: Bearer <token>

Response:
{
  "success": true,
  "watchlist": ["AAPL", "GOOGL", "MSFT"]
}
```

### Recommendations API
```typescript
// Get latest recommendations
GET /api/v1/recommendations?symbols=AAPL,GOOGL&limit=10
Authorization: Bearer <token>

Response:
{
  "recommendations": [
    {
      "id": "rec_abc123",
      "symbol": "AAPL",
      "signal": "BUY",
      "confidence": 0.92,
      "reasoning": "Strong earnings beat + bullish sentiment + technical breakout",
      "priceTarget": 210,
      "timestamp": "2025-02-01T21:31:15Z",
      "tier": "tier1",
      "processingTime": 1150
    }
  ],
  "pagination": {
    "hasMore": true,
    "nextCursor": "cursor_xyz"
  }
}
```

---

## Error Handling and Edge Cases

### Connection Failures
```typescript
// SSE Connection Error
interface SSEConnectionError {
  type: 'connection_error';
  data: {
    error: 'connection_lost' | 'server_error' | 'rate_limited';
    message: string;
    retryAfter?: number; // seconds
  };
  metadata: {
    timestamp: number;
    reconnectAttempt: number;
  };
}

// AppSync Connection Error
interface AppSyncError {
  errors: [
    {
      message: string;
      errorType: 'Unauthorized' | 'ValidationError' | 'InternalError';
      path: string[];
    }
  ];
}
```

### Data Quality Issues
```typescript
// Data validation warnings via SSE
interface DataQualityWarning {
  type: 'data_warning';
  data: {
    symbol: string;
    issue: 'conflicting_data' | 'stale_data' | 'low_confidence';
    message: string;
    impact: 'signal_delayed' | 'confidence_reduced' | 'analysis_incomplete';
  };
  metadata: {
    timestamp: number;
    severity: 'low' | 'medium' | 'high';
  };
}
  response: String
  context: ChatContext
  timestamp: AWSDateTime!
}

type ChatContext {
  symbol: String
  signalId: String
}

type Mutation {
  sendChatMessage(input: ChatMessageInput!): ChatMessage
}

type Subscription {
  onChatResponse(userId: String!): ChatMessage
    @aws_subscribe(mutations: ["sendChatMessage"])
}

// Phase 3: DynamoDB Chat Storage
interface ChatMessageRecord {
  PK: string;          // "USER#user123"
  SK: string;          // "MSG#timestamp"
  userId: string;
  message: string;
  response?: string;
  context?: {
    symbol: string;
    signalId: string;
  };
  timestamp: number;
  ttl: number;         // Auto-delete after 30 days
}
```

#### Phase 4: Multi-User, Multi-Stock
*Full-featured API with user management and multiple stocks*

```typescript
// Phase 4: User Authentication & Subscriptions
interface Phase4Connection {
  type: 'connect';
  userId: string;
  sessionToken: string;
  subscriptions: {
    symbols: string[]; // ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'NVDA']
    eventTypes: ('instant_signal' | 'comprehensive_analysis' | 'chat' | 'live_stream')[];
    filters: {
      confidenceThreshold: number;
      focusStocksOnly: boolean;
    };
  };
}

// Phase 4: Subscription Management (Client → Server)
interface Phase4Subscription {
  action: 'subscribe' | 'unsubscribe';
  data: {
    symbols: string[];
    eventTypes: string[];
    filters?: {
      confidenceThreshold: number;
      focusStocksOnly: boolean;
    };
  };
}

// Phase 4: Multi-Stock Signals
interface Phase4InstantSignal {
  type: 'instant_signal';
  data: {
    symbol: string; // Any subscribed stock
    signal: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reason: string;
    priceTarget?: number;
    stopLoss?: number;
  };
  metadata: {
    processingTime: number;
    tier: 'tier1' | 'tier2' | 'tier3';
    focusStock: boolean; // Is this a user's focus stock?
    timestamp: number;
  };
}

// Phase 4: Alert Notifications
interface Phase4Alert {
  type: 'alert';
  data: {
    symbol: string;
    signal: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reason: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
  };
  metadata: {
    alertId: string;
    timestamp: number;
    userThreshold: number; // User's confidence threshold that triggered this
  };
}
```

### Implementation Timeline by Phase

#### Phase 1 Implementation (Weeks 1-6)
```typescript
// MVP: Simple Server-Sent Events
class Phase1SSEServer {
  private connections = new Set<Response>();
  
  // SSE endpoint for AAPL stream
  handleSSEConnection(req: Request, res: Response) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    
    this.connections.add(res);
    
    // Send initial status
    this.sendToClient(res, {
      type: 'status',
      data: { status: 'monitoring', symbol: 'AAPL', message: 'Monitoring AAPL...' }
    });
  }
  
  // Broadcast signal to all connected clients
  broadcastInstantSignal(signal: Phase1InstantSignal) {
    const data = `data: ${JSON.stringify(signal)}\n\n`;
    this.connections.forEach(res => {
      res.write(data);
    });
  }
}

// Frontend: Simple SSE client
const eventSource = new EventSource('https://stocks.adaptors.ai/stream/aapl');
eventSource.onmessage = (event) => {
  const signal = JSON.parse(event.data);
  displaySignal(signal); // Show in UI
};
```

#### Phase 2 Implementation (Weeks 7-10)
```typescript
// Add comprehensive analysis to existing SSE stream
class Phase2SSEServer extends Phase1SSEServer {
  broadcastComprehensiveAnalysis(analysis: Phase2ComprehensiveAnalysis) {
    const data = `data: ${JSON.stringify(analysis)}\n\n`;
    this.connections.forEach(res => {
      res.write(data);
    });
  }
  
  // Same SSE connection, additional message types
  // Still unidirectional, still AAPL only
  // Dual-path: instant + comprehensive via same SSE stream
}

// Frontend: Enhanced SSE message handling
eventSource.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'instant_signal':
      showInstantSignal(message);
      break;
    case 'comprehensive_analysis':
      showComprehensiveAnalysis(message);
      break;
    case 'status':
      updateStatus(message);
      break;
  }
};
```

#### Phase 3 Implementation (Weeks 11-14)
```typescript
// Dual-connection architecture: SSE + AppSync
class Phase3DualConnectionServer {
  // SSE Server (unchanged from Phase 2)
  private sseServer = new Phase2SSEServer();
  
  // AppSync Chat (new)
  private appSyncConfig = {
    graphqlEndpoint: 'https://[id].appsync-api.us-east-1.amazonaws.com/graphql',
    realtimeEndpoint: 'wss://[id].appsync-realtime-api.us-east-1.amazonaws.com/graphql',
    region: 'us-east-1'
  };
  
  // SSE continues unchanged
  broadcastSignal(signal: any) {
    this.sseServer.broadcastInstantSignal(signal);
  }
  
  // Chat handled by AppSync + Lambda
  // No changes needed to SSE implementation
}

// Frontend: Dual connections
class Phase3Frontend {
  // Left panel: SSE live stream (unchanged)
  private liveStream = new EventSource('https://stocks.adaptors.ai/stream/aapl');
  
  // Right panel: AppSync chat (new)
  private chatClient = generateClient();
  
  initializeLiveStream() {
    this.liveStream.onmessage = (event) => {
      const signal = JSON.parse(event.data);
      this.updateLiveStreamPanel(signal);
    };
  }
  
  initializeChat() {
    this.chatClient.graphql({
      query: subscriptions.onChatResponse,
      variables: { userId: this.userId }
    }).subscribe({
      next: (response) => {
        this.updateChatPanel(response.data);
      }
    });
  }
}
```

#### Phase 4 Implementation (Weeks 15-24)
```typescript
// Full-featured multi-user system
class Phase4WebSocketServer {
  private userConnections = new Map<string, UserConnection>();
  
  onConnect(client: WebSocket, userId: string, sessionToken: string) {
    // Authenticate user
    // Load user preferences
    // Set up personalized subscriptions
  }
  
  onMessage(client: WebSocket, message: string) {
    const parsed = JSON.parse(message);
    const user = this.getUserFromClient(client);
    
    switch (parsed.action) {
      case 'subscribe':
        this.handleSubscription(user, parsed);
        break;
      case 'chat':
        this.handleChat(user, parsed);
        break;
      case 'configure_alerts':
        this.handleAlertConfig(user, parsed);
        break;
    }
  }
  
  // Multi-user, multi-stock, full features
}
```

### Customer Experience Examples by Phase

#### Phase 1: MVP Customer Experience
```typescript
// Customer opens webpage
// SSE connects automatically to live stream
// Sees: "Monitoring AAPL for breaking news..."

// Initial SSE status message:
{
  "type": "status",
  "data": {
    "status": "monitoring",
    "symbol": "AAPL",
    "message": "Monitoring AAPL for breaking news...",
    "timestamp": 1738442470000
  }
}

// Apple earnings news breaks at 4:30 PM
// Within 1.2 seconds, user sees via SSE:
{
  "type": "instant_signal",
  "data": {
    "symbol": "AAPL",
    "signal": "BUY",
    "confidence": 0.87,
    "reason": "Earnings beat expectations by 4.7%",
    "timestamp": 1738442475123
  },
  "metadata": {
    "processingTime": 1150,
    "cacheHit": true,
    "tier": "tier1"
  }
}

// Customer can immediately act on this signal
// Single SSE connection, simple and reliable
// Auto-reconnection handled by browser
```

#### Phase 2: Enhanced Analysis Experience
```typescript
// Customer receives instant signal (same as Phase 1)
// 3 seconds later, sees: "📊 Analyzing technical indicators and sentiment..."
// 6 seconds total, receives:

{
  "type": "comprehensive_analysis",
  "data": {
    "symbol": "AAPL",
    "signal": "BUY",
    "confidence": 0.92, // Upgraded from 0.87
    "reasoning": {
      "earnings": {
        "actual": 2.46,
        "expected": 2.35,
        "surprise": 0.047
      },
      "sentiment": {
        "score": 0.84,
        "summary": "Very positive sentiment across major news sources"
      },
      "technical": {
        "rsi": 65.4,
        "trend": "bullish",
        "support": 185.0,
        "resistance": 195.0
      }
    },
    "priceTarget": 210,
    "riskLevel": "medium"
  },
  "metadata": {
    "processingTime": 5800,
    "tier": "tier3",
    "timestamp": 1738442480923,
    "previousSignalId": "signal_abc123"
  }
}

// Customer now has both speed AND depth
// Professional-grade analysis in 6 seconds
```

#### Phase 3: Dual-Connection Interactive Experience
```typescript
// Left Panel: SSE Live Stream (continues unchanged)
// Customer sees BUY signal and comprehensive analysis via SSE

// Right Panel: AppSync Chat (new)
// Customer types: "Why is the confidence so high?"

// GraphQL Mutation sent to AppSync:
mutation SendChatMessage($input: ChatMessageInput!) {
  sendChatMessage(input: $input) {
    id
    message
    response
    timestamp
  }
}

// Variables:
{
  "input": {
    "message": "Why is the confidence so high?",
    "context": {
      "symbol": "AAPL",
      "signalId": "signal_abc123"
    }
  }
}

// AppSync processes via Lambda, stores in DynamoDB
// Within 2 seconds, customer receives via GraphQL subscription:
{
  "data": {
    "onChatResponse": {
      "id": "chat_msg_456",
      "message": "Why is the confidence so high?",
      "response": "The confidence is high (92%) because of three strong factors: 1) Earnings beat expectations by 4.7% ($2.46 vs $2.35 expected), 2) Sentiment analysis shows 84% positive sentiment across major news sources, 3) Technical analysis confirms a bullish breakout above $190 resistance level.",
      "context": {
        "symbol": "AAPL",
        "signalId": "signal_abc123"
      },
      "timestamp": "2025-02-01T21:31:26.800Z"
    }
  }
}

// Two independent connections:
// - SSE: Fast, reliable live stream (left panel)
// - AppSync: Rich, persistent chat (right panel)
```

#### Phase 4: Multi-Stock, Multi-User Experience
```typescript
// Customer has personalized watchlist: AAPL, GOOGL, MSFT, TSLA, NVDA
// Customer receives signals for all their stocks
// Other users get their own personalized streams

// Customer receives alert for high-confidence signal:
{
  "type": "alert",
  "data": {
    "symbol": "GOOGL",
    "signal": "BUY",
    "confidence": 0.94,
    "reason": "Cloud revenue beat by 12%, AI partnerships announced",
    "urgency": "high"
  },
  "metadata": {
    "alertId": "alert_xyz789",
    "timestamp": 1738442500000,
    "userThreshold": 0.9 // Customer's alert threshold
  }
}

// Customer can manage multiple stocks
// Personalized experience
// Team collaboration features
```

### Error Handling and Edge Cases

#### Connection Failures
```typescript
// WebSocket reconnection logic
interface ConnectionError {
  type: 'connection_error';
  data: {
    error: 'connection_lost' | 'authentication_failed' | 'rate_limited';
    message: string;
    retryAfter?: number; // seconds
  };
  metadata: {
    timestamp: number;
    reconnectAttempt: number;
  };
}

// Graceful degradation
// If WebSocket fails, fallback to HTTP polling
// If real-time fails, show cached data with warning
```

#### Data Quality Issues
```typescript
// Data validation errors
interface DataQualityWarning {
  type: 'data_warning';
  data: {
    symbol: string;
    issue: 'conflicting_data' | 'stale_data' | 'low_confidence';
    message: string;
    impact: 'signal_delayed' | 'confidence_reduced' | 'analysis_incomplete';
  };
  metadata: {
    timestamp: number;
    severity: 'low' | 'medium' | 'high';
  };
}
```
```

### REST API (Configuration & Historical Data)

HTTP endpoints for user configuration, historical data, and non-real-time operations.

#### Authentication

```typescript
// JWT-based authentication
POST /api/v1/auth/login
{
  "email": "user@adaptors.ai",
  "password": "securepassword"
}

Response:
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600,
  "user": {
    "id": "user_123",
    "email": "user@adaptors.ai",
    "plan": "professional"
  }
}
```

#### User Profile Management

```typescript
// Get user profile
GET /api/v1/user/profile
Authorization: Bearer <token>

Response:
{
  "userId": "user_123",
  "email": "user@adaptors.ai",
  "watchlist": ["AAPL", "GOOGL", "MSFT"],
  "preferences": {
    "riskTolerance": "medium",
    "sectors": ["technology", "healthcare"],
    "alertThresholds": {
      "confidence": 0.8,
      "priceChange": 0.05
    },
    "focusStocks": ["AAPL", "GOOGL"]
  },
  "subscription": {
    "plan": "professional",
    "expiresAt": "2025-12-31T23:59:59Z"
  }
}

// Update user preferences
PUT /api/v1/user/preferences
{
  "riskTolerance": "high",
  "alertThresholds": {
    "confidence": 0.75,
    "priceChange": 0.03
  },
  "focusStocks": ["AAPL", "GOOGL", "MSFT", "TSLA", "NVDA"]
}
```

#### Watchlist Management

```typescript
// Get watchlist
GET /api/v1/user/watchlist

// Add stocks to watchlist
POST /api/v1/user/watchlist
{
  "symbols": ["AAPL", "GOOGL"],
  "setAsFocus": true
}

// Remove from watchlist
DELETE /api/v1/user/watchlist
{
  "symbols": ["MSFT"]
}
```

#### Historical Data & Performance

```typescript
// Get recommendation history
GET /api/v1/recommendations/history?symbol=AAPL&limit=50&offset=0

Response:
{
  "recommendations": [
    {
      "id": "rec_abc123",
      "symbol": "AAPL",
      "recommendation": "BUY",
      "confidence": 0.87,
      "timestamp": "2025-02-01T21:31:15Z",
      "reasoning": "Strong earnings beat with positive guidance",
      "performance": {
        "priceAtSignal": 191.25,
        "priceAfter1h": 203.75,
        "priceAfter24h": 202.40,
        "return1h": 0.065,
        "return24h": 0.058
      },
      "tier": "tier1"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 50,
    "offset": 0,
    "hasMore": true
  }
}

// Get performance metrics
GET /api/v1/performance/summary?period=30d

Response:
{
  "period": "30d",
  "totalRecommendations": 45,
  "accuracy": {
    "overall": 0.78,
    "byType": {
      "BUY": 0.82,
      "SELL": 0.75,
      "HOLD": 0.76
    },
    "byTier": {
      "tier1": 0.85,
      "tier2": 0.80,
      "tier3": 0.75
    }
  },
  "averageReturn": {
    "1h": 0.034,
    "24h": 0.028,
    "7d": 0.045
  },
  "topPerformingStocks": [
    {"symbol": "AAPL", "accuracy": 0.92, "avgReturn": 0.056},
    {"symbol": "GOOGL", "accuracy": 0.88, "avgReturn": 0.041}
  ]
}
```

#### System Status & Health

```typescript
// Get system status
GET /api/v1/system/status

Response:
{
  "status": "healthy",
  "services": {
    "dataIngestion": {
      "status": "healthy",
      "latency": 245,
      "uptime": 0.999
    },
    "analysisEngine": {
      "status": "healthy", 
      "avgProcessingTime": 4.2,
      "queueDepth": 3
    },
    "cache": {
      "status": "healthy",
      "hitRate": 0.87,
      "avgResponseTime": 0.8
    }
  },
  "performance": {
    "fastPathAvg": 0.95,
    "comprehensivePathAvg": 5.2,
    "cacheHitRate": 0.87
  }
}
```

### GraphQL API (Optional - Rich Chat Interface)

Optional GraphQL interface for complex chat queries and rich data relationships.

```graphql
# Schema Definition
type Recommendation {
  id: ID!
  symbol: String!
  recommendation: RecommendationType!
  confidence: Float!
  reasoning: ReasoningDetail!
  timestamp: AWSDateTime!
  performance: PerformanceMetrics
  tier: TierType!
}

type ReasoningDetail {
  earnings: EarningsAnalysis
  sentiment: SentimentAnalysis
  technical: TechnicalAnalysis
  sector: SectorAnalysis
}

type ChatSession {
  id: ID!
  userId: String!
  messages: [ChatMessage!]!
  context: ChatContext
  createdAt: AWSDateTime!
  updatedAt: AWSDateTime!
}

type Query {
  # Get recommendation with full context
  getRecommendation(id: ID!): Recommendation
  
  # Get recommendations with complex filtering
  getRecommendations(
    symbols: [String!]
    dateRange: DateRangeInput
    minConfidence: Float
    tiers: [TierType!]
    limit: Int = 10
  ): RecommendationConnection
  
  # Get chat history with context
  getChatHistory(sessionId: ID!): ChatSession
  
  # Search recommendations by reasoning
  searchRecommendations(
    query: String!
    filters: RecommendationFilters
  ): [Recommendation!]!
}

type Mutation {
  # Send chat message
  sendChatMessage(input: ChatMessageInput!): ChatMessage
  
  # Update user preferences
  updateUserPreferences(input: UserPreferencesInput!): UserProfile
}

type Subscription {
  # Real-time recommendation updates
  onRecommendationUpdate(symbols: [String!]): Recommendation
    @aws_subscribe(mutations: ["createRecommendation"])
  
  # Chat message updates
  onChatMessage(sessionId: String!): ChatMessage
    @aws_subscribe(mutations: ["sendChatMessage"])
}

# Example Queries
query GetAppleRecommendations {
  getRecommendations(
    symbols: ["AAPL"]
    dateRange: { start: "2025-01-01", end: "2025-02-01" }
    minConfidence: 0.8
  ) {
    edges {
      node {
        id
        recommendation
        confidence
        reasoning {
          earnings {
            actual
            expected
            surprise
          }
          sentiment {
            score
            keywords
          }
        }
        performance {
          return1h
          return24h
        }
      }
    }
  }
}
```

### Error Handling

```typescript
// Standard error response format
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: number;
    requestId: string;
  };
}

// Common error codes
const ErrorCodes = {
  // Authentication
  UNAUTHORIZED: 'AUTH_001',
  TOKEN_EXPIRED: 'AUTH_002',
  INVALID_CREDENTIALS: 'AUTH_003',
  
  // Validation
  INVALID_SYMBOL: 'VAL_001',
  INVALID_PARAMETERS: 'VAL_002',
  MISSING_REQUIRED_FIELD: 'VAL_003',
  
  // Rate Limiting
  RATE_LIMIT_EXCEEDED: 'RATE_001',
  QUOTA_EXCEEDED: 'RATE_002',
  
  // System
  SERVICE_UNAVAILABLE: 'SYS_001',
  INTERNAL_ERROR: 'SYS_002',
  TIMEOUT: 'SYS_003',
  
  // Data
  SYMBOL_NOT_FOUND: 'DATA_001',
  INSUFFICIENT_DATA: 'DATA_002',
  DATA_CONFLICT: 'DATA_003'
};
```

### Rate Limiting

```typescript
// Rate limiting headers
interface RateLimitHeaders {
  'X-RateLimit-Limit': string;      // "1000"
  'X-RateLimit-Remaining': string;  // "999"
  'X-RateLimit-Reset': string;      // "1738442475"
  'X-RateLimit-Window': string;     // "3600"
}

// Rate limits by endpoint
const RateLimits = {
  '/api/v1/recommendations/*': '100/minute',
  '/api/v1/user/*': '50/minute', 
  '/api/v1/system/status': '10/minute',
  'WebSocket connections': '10/user',
  'WebSocket messages': '1000/minute/connection'
};
```



Streams:
  UNH
    Sources
      Benzinga
      SeekingAlpha
      Reuters
  BBAI
    Sources
      Benzinga


APIKeys:
  Beta:
    Benzinga: key1
    SeekingAlpha: key2
  Prod:
    Benzinga: key1
    SeekingAlpha: key2
