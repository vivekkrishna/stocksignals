import React from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';

interface StockOption {
  symbol: string;
  name: string;
  description: string;
  color: string;
}

const FEATURED_STOCKS: StockOption[] = [
  {
    symbol: 'BBAI',
    name: 'BigBear.ai Holdings',
    description: 'AI and machine learning solutions',
    color: '#1f6feb'
  },
  {
    symbol: 'UNH',
    name: 'UnitedHealth Group',
    description: 'Healthcare and insurance services',
    color: '#238636'
  },
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    description: 'Technology and consumer electronics',
    color: '#f85149'
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    description: 'Electric vehicles and clean energy',
    color: '#ffa657'
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    description: 'Graphics processing and AI chips',
    color: '#00d4aa'
  }
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [customSymbol, setCustomSymbol] = React.useState('');

  const handleStockSelect = (symbol: string) => {
    navigate(`/${symbol}`);
  };

  const handleCustomSymbol = () => {
    const symbol = customSymbol.trim().toUpperCase();
    if (symbol && symbol.length >= 1 && symbol.length <= 5) {
      navigate(`/stock/${symbol}`);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCustomSymbol();
    }
  };

  return (
    <div className="home-page">
      <header className="home-header">
        <h1>Stock Trading Assistant</h1>
        <p>Get real-time trading signals and chat with AI about market activity</p>
      </header>

      <main className="home-content">
        <section className="featured-stocks">
          <h2>Featured Stocks</h2>
          <div className="stock-grid">
            {FEATURED_STOCKS.map(stock => (
              <button
                key={stock.symbol}
                className="stock-card"
                onClick={() => handleStockSelect(stock.symbol)}
                style={{ borderLeftColor: stock.color }}
              >
                <div className="stock-symbol">{stock.symbol}</div>
                <div className="stock-name">{stock.name}</div>
                <div className="stock-description">{stock.description}</div>
                <div className="stock-action">
                  View Live Stream →
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="custom-stock">
          <h2>Or Enter Any Stock Symbol</h2>
          <div className="custom-input">
            <input
              type="text"
              value={customSymbol}
              onChange={(e) => setCustomSymbol(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter symbol (e.g., MSFT, GOOGL)"
              maxLength={5}
              className="symbol-input"
            />
            <button
              onClick={handleCustomSymbol}
              disabled={!customSymbol.trim()}
              className="go-button"
            >
              Go Live
            </button>
          </div>
        </section>

        <section className="features">
          <h2>What You'll Get</h2>
          <div className="features-grid">
            <div className="feature">
              <div className="feature-icon">⚡</div>
              <h3>Instant Signals</h3>
              <p>Get BUY/SELL/HOLD recommendations within seconds of market events</p>
            </div>
            <div className="feature">
              <div className="feature-icon">💬</div>
              <h3>AI Chat</h3>
              <p>Ask questions about signals and get intelligent explanations</p>
            </div>
            <div className="feature">
              <div className="feature-icon">📊</div>
              <h3>Live Stream</h3>
              <p>Real-time market activity and signal updates via WebSocket</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <p>Phase 1 MVP - More features coming in Phase 2 & 3</p>
      </footer>
    </div>
  );
};