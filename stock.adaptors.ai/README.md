# Stock Adaptors AI - Component-Based Architecture

This directory contains the component-based architecture for the Stock Trading Assistant, with each component from the high-level architecture diagram implemented as a separate package.

## Architecture Overview

Based on the high-level architecture diagram, each letter/component is implemented as a dedicated package:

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
```

## Component Packages

### Data Ingestion Layer
- **A**: `benzinga-client/` - Benzinga API client (renamed from benzinga-kotlin)
- **B**: `alpha-vantage-client/` - Alpha Vantage API client
- **C**: `financial-modeling-prep-client/` - Financial Modeling Prep API client
- **D**: `data-ingestion-service/` - Multi-source data ingestion orchestrator

### Dual Processing Strategy
- **E**: `event-router/` - Intelligent event classification and routing
- **F**: `scenario-cache/` - Redis-based scenario lookup service
- **G**: `instant-signal-generator/` - Fast path signal generation
- **H**: `websocket-gateway/` - Real-time communication gateway
- **I**: `user-notification/` - User notification delivery service
- **J**: `data-reconciliation-engine/` - Cross-source data validation
- **K**: `event-stream-processor/` - Background event processing
- **L**: `news-analysis-engine/` - NLP-based news sentiment analysis
- **M**: `technical-analysis-engine/` - Technical indicator calculations
- **N**: `recommendation-engine/` - ML-based recommendation generation
- **O**: `enhanced-analysis/` - Progressive analysis enhancement

### Pre-Processing (Offline)
- **P**: `earnings-calendar/` - Scheduled events management
- **Q**: `scenario-precomputation/` - Offline scenario generation
- **R**: `redis-cache/` - Cache management service

### Storage Layer
- **S**: `timeseries-db/` - Time series data management
- **T**: `document-store/` - Document-based data storage

### Frontend
- **U**: `live-stream-ui/` - Real-time data visualization (existing frontend)
- **V**: `chat-interface/` - Conversational AI interface
- **W**: `dashboard/` - Trading dashboard and analytics

## Development Milestones

### Phase 1: Foundation (Current Priority)
- **Milestone 1.1**: Complete BenzingaClient with real-time stock streaming in terminal
- **Milestone 1.2**: Implement basic Event Router for message classification
- **Milestone 1.3**: Set up WebSocket Gateway for real-time communication

### Phase 2: Fast Path Implementation
- **Milestone 2.1**: Implement Scenario Cache with Redis
- **Milestone 2.2**: Build Instant Signal Generator
- **Milestone 2.3**: Connect User Notification system

### Phase 3: Background Processing
- **Milestone 3.1**: Implement Data Reconciliation Engine
- **Milestone 3.2**: Build News Analysis Engine
- **Milestone 3.3**: Implement Technical Analysis Engine
- **Milestone 3.4**: Complete Full Recommendation Engine

### Phase 4: Integration & Enhancement
- **Milestone 4.1**: Integrate all components
- **Milestone 4.2**: Implement Enhanced Analysis
- **Milestone 4.3**: Complete end-to-end testing

## Getting Started

Each component is designed to be independently developable and testable. Start with Phase 1 components and progress through the milestones.

```bash
# Start with BenzingaClient
cd benzinga-client
./gradlew run

# Monitor real-time stock data
./gradlew streamStocks --stocks=AAPL,TSLA,NVDA
```