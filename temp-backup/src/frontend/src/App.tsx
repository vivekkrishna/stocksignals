import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { StockStreamPage } from './pages/StockStreamPage';
import { HomePage } from './pages/HomePage';
import './App.css';

const App: React.FC = () => {
  return (
    <Router>
      <div className="app">
        <Routes>
          {/* Home page with stock selection */}
          <Route path="/" element={<HomePage />} />
          
          {/* Individual stock stream pages */}
          <Route path="/stock/:symbol" element={<StockStreamPageWrapper />} />
          
          {/* Direct routes for common stocks */}
          <Route path="/BBAI" element={<StockStreamPage symbol="BBAI" />} />
          <Route path="/UNH" element={<StockStreamPage symbol="UNH" />} />
          <Route path="/AAPL" element={<StockStreamPage symbol="AAPL" />} />
          <Route path="/TSLA" element={<StockStreamPage symbol="TSLA" />} />
          <Route path="/NVDA" element={<StockStreamPage symbol="NVDA" />} />
          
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