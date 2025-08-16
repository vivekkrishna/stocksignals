# Dependency Injection Architecture

## 🏗️ Overview

This implements a complete dependency injection architecture for the Stock Trading Assistant WebSocket server, allowing seamless switching between mock and real data sources with proper separation of concerns.

## 📁 Architecture Structure

```
src/backend/
├── di/
│   ├── interfaces.ts          # Core interfaces and contracts
│   ├── types.ts              # DI symbols and types
│   └── container.ts          # IoC container configuration
├── factories/
│   └── DataSourceFactory.ts  # Factory for creating data sources and servers
├── services/
│   └── SignalService.ts      # Main orchestration service
├── websocket/
│   └── WebSocketServerImpl.ts # WebSocket server implementation
└── server.ts                 # Main entry point

scripts/
└── start-server.sh           # Server startup script with configuration
```

## 🎯 Key Components

### 1. **Interfaces** (`src/backend/di/interfaces.ts`)
- `ISignalDataSource` - Contract for data sources (mock/real)
- `IWebSocketServer` - Contract for WebSocket server implementations
- `ISignalService` - Main service orchestration interface
- `IDataSourceFactory` - Factory interface for creating components

### 2. **Dependency Injection Container** (`src/backend/di/container.ts`)
- Configures all dependencies using Inversify
- Environment-based configuration
- Singleton scope for services
- Dynamic value binding for factories

### 3. **Data Source Factory** (`src/backend/factories/DataSourceFactory.ts`)
- Creates appropriate data source based on configuration
- Supports mock, real, and hybrid modes
- Handles fallback scenarios (e.g., missing API keys)

### 4. **WebSocket Server Implementation** (`src/backend/websocket/WebSocketServerImpl.ts`)
- Full-featured WebSocket server with client management
- Subscription tracking per client
- Heartbeat/ping-pong for connection health
- Broadcast capabilities (all clients or symbol-specific)

### 5. **Signal Service** (`src/backend/services/SignalService.ts`)
- Main orchestration service
- Connects data sources to WebSocket server
- Handles client subscriptions and signal routing
- Manages service lifecycle (start/stop)

## 🚀 Usage

### Quick Start

```bash
# Install dependencies
npm install

# Start with mock data (default)
npm run start:dev

# Start with fast mock data for demos
npm run start:demo

# Start with real Benzinga data (requires API key)
BENZINGA_API_KEY=your_key npm run start:real
```

### Advanced Configuration

```bash
# Custom configuration
./scripts/start-server.sh --mode mock --port 8080 --interval 2000

# Real data mode
BENZINGA_API_KEY=your_key ./scripts/start-server.sh --mode real

# Fast testing mode
./scripts/start-server.sh --mode mock --interval 1000 --no-events
```

## ⚙️ Environment Variables

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `SIGNAL_DATA_MODE` | Data source mode | `mock` | `mock`, `real`, `hybrid` |
| `WS_PORT` | WebSocket server port | `8080` | `8080` |
| `MOCK_DATA_INTERVAL` | Mock signal interval (ms) | `4000` | `2000` |
| `ENABLE_EVENTS` | Include upcoming events | `true` | `true`, `false` |
| `BENZINGA_API_KEY` | Benzinga API key | - | `your_api_key` |
| `FOCUS_STOCKS` | Priority stocks | `AAPL,TSLA,NVDA` | `AAPL,MSFT,GOOGL` |

## 🔌 WebSocket Protocol

### Client → Server Messages

```json
// Subscribe to a stock
{
  "type": "subscribe",
  "symbol": "AAPL"
}

// Unsubscribe from a stock
{
  "type": "unsubscribe", 
  "symbol": "AAPL"
}

// Ping for connection health
{
  "type": "ping"
}
```

### Server → Client Messages

```json
// Trading signal
{
  "type": "signal",
  "data": {
    "symbol": "AAPL",
    "recommendation": "BUY",
    "confidence": 0.87,
    "reasoning": "Earnings beat expectations by 4.7%",
    "timestamp": "2024-01-15T16:30:00.000Z",
    "price": 185.50,
    "change": 2.30,
    "changePercent": 1.26
  }
}

// Status update
{
  "type": "status",
  "data": {
    "message": "Connected to Stock Trading Assistant",
    "dataSourceStatus": "connected",
    "timestamp": "2024-01-15T16:30:00.000Z"
  }
}

// Error message
{
  "type": "error",
  "data": {
    "message": "Invalid message format"
  }
}
```

## 🧪 Testing the Implementation

### 1. Start the Server
```bash
npm run start:demo  # Fast mock data every 2 seconds
```

### 2. Test WebSocket Connection
```javascript
// Browser console or Node.js
const ws = new WebSocket('ws://localhost:8080');

ws.onopen = () => {
  console.log('Connected!');
  // Subscribe to AAPL
  ws.send(JSON.stringify({
    type: 'subscribe',
    symbol: 'AAPL'
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Received:', message);
};
```

### 3. Expected Output
- Connection confirmation message
- Subscription confirmation
- Regular AAPL trading signals every 2 seconds
- Realistic price data and reasoning

## 🔄 Data Source Modes

### Mock Mode (`--mode mock`)
- **Purpose**: Development, testing, demos
- **Features**: Realistic mock data, configurable intervals, upcoming events
- **Benefits**: No API keys required, predictable data, fast iteration

### Real Mode (`--mode real`)
- **Purpose**: Production use with live market data
- **Features**: Real Benzinga API integration, live prices, actual events
- **Requirements**: Valid API keys, internet connection

### Hybrid Mode (`--mode hybrid`) - TODO
- **Purpose**: Fallback and testing scenarios
- **Features**: Real data with mock fallback, data validation
- **Use Cases**: API rate limiting, partial outages

## 🏆 Benefits of This Architecture

### 1. **Clean Separation of Concerns**
- Data sources are completely decoupled from WebSocket handling
- Easy to swap implementations without changing business logic
- Clear interfaces define contracts

### 2. **Environment Flexibility**
- Single codebase supports development, testing, and production
- Easy configuration switching via environment variables
- No code changes needed for different deployment scenarios

### 3. **Testability**
- All dependencies are injected, making unit testing straightforward
- Mock implementations for isolated testing
- Integration tests can use real or mock data sources

### 4. **Scalability**
- Factory pattern allows adding new data sources easily
- WebSocket server handles multiple clients efficiently
- Service-oriented architecture supports horizontal scaling

### 5. **Production Ready**
- Proper error handling and graceful shutdown
- Connection health monitoring and heartbeat
- Comprehensive logging and monitoring hooks

## 🔧 Extending the Architecture

### Adding a New Data Source

1. **Implement the Interface**
```typescript
export class YahooFinanceDataSource implements ISignalDataSource {
  // Implement all interface methods
}
```

2. **Update the Factory**
```typescript
// In DataSourceFactory.ts
case 'yahoo':
  return new YahooFinanceDataSource(config);
```

3. **Configure Environment**
```bash
SIGNAL_DATA_MODE=yahoo YAHOO_API_KEY=your_key npm run start:real
```

### Adding New WebSocket Message Types

1. **Update Interface**
```typescript
// Add new message type to protocol
```

2. **Handle in WebSocket Server**
```typescript
// Add case in handleClientMessage()
```

3. **Update Client Code**
```typescript
// Handle new message type in frontend
```

This architecture provides a solid foundation for the Stock Trading Assistant with proper dependency injection, making it maintainable, testable, and production-ready.