import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { StockStreamPage } from './pages/StockStreamPage';
import { HomePage } from './pages/HomePage';
import { getConfiguredStocks } from '@stock-trading-assistant/common-utils';
import './App.css';

const App: React.FC = () => {
  // Get configured stocks from DI system
  const [configuredStocks, setConfiguredStocks] = React.useState<string[]>([]);

  React.useEffect(() => {
    getConfiguredStocks().then(setConfiguredStocks);
  }, []);

  return (
    <Router>
      <div className="app">
        <Routes>
          {/* Home page with stock selection */}
          <Route path="/" element={<HomePage />} />

          {/* Individual stock stream pages */}
          <Route path="/stock/:symbol" element={<StockStreamPageWrapper />} />

          {/* Dynamic routes for configured stocks */}
          {configuredStocks.map(symbol => (
            <Route
              key={symbol}
              path={`/${symbol}`}
              element={<StockStreamPage symbol={symbol} />}
            />
          ))}

          {/* Redirect unknown routes to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
};

// Wrapper to extract symbol from URL params
const StockStreamPageWrapper: React.FC = () => {
  const symbol = window.location.pathname.split('/').pop()?.toUpperCase() || 'AAPL';
  return <StockStreamPage symbol={symbol} />;
};

export default App;