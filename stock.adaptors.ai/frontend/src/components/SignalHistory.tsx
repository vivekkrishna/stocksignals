import React from 'react';
import { Signal } from '../types/Signal';
import './SignalHistory.css';

interface SignalHistoryProps {
  signals: Signal[];
}

export const SignalHistory: React.FC<SignalHistoryProps> = ({ signals }) => {
  const [isExpanded, setIsExpanded] = React.useState(false);
  
  // Group signals by symbol for performance tracking
  const signalsBySymbol = React.useMemo(() => {
    const grouped: Record<string, Signal[]> = {};
    signals.forEach(signal => {
      if (!grouped[signal.symbol]) {
        grouped[signal.symbol] = [];
      }
      grouped[signal.symbol]!.push(signal);
    });
    return grouped;
  }, [signals]);

  const getPerformanceStats = (symbolSignals: Signal[]) => {
    const total = symbolSignals.length;
    const buySignals = symbolSignals.filter(s => s.recommendation === 'BUY').length;
    const sellSignals = symbolSignals.filter(s => s.recommendation === 'SELL').length;
    const holdSignals = symbolSignals.filter(s => s.recommendation === 'HOLD').length;
    
    const avgConfidence = symbolSignals.reduce((sum, s) => sum + s.confidence, 0) / total;
    
    return {
      total,
      buy: buySignals,
      sell: sellSignals,
      hold: holdSignals,
      avgConfidence
    };
  };

  const formatConfidence = (confidence: number) => {
    return `${Math.round(confidence * 100)}%`;
  };

  const recentSignals = signals.slice(-5).reverse(); // Show last 5 signals

  return (
    <div className="signal-history">
      <div className="history-header">
        <h3>Signal History</h3>
        <button 
          className="expand-btn"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? '−' : '+'}
        </button>
      </div>

      {!isExpanded ? (
        <div className="history-summary">
          <div className="total-signals">
            <span className="count">{signals.length}</span>
            <span className="label">Total Signals</span>
          </div>
          
          {recentSignals.length > 0 && (
            <div className="recent-signals">
              <h4>Recent</h4>
              {recentSignals.map((signal, index) => (
                <div key={`recent-${index}`} className="recent-signal">
                  <span className="signal-symbol">{signal.symbol}</span>
                  <span 
                    className={`signal-recommendation ${signal.recommendation.toLowerCase()}`}
                  >
                    {signal.recommendation}
                  </span>
                  <span className="signal-confidence">
                    {formatConfidence(signal.confidence)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="history-details">
          {Object.keys(signalsBySymbol).length === 0 ? (
            <div className="empty-history">
              <p>No signals yet</p>
            </div>
          ) : (
            <div className="symbol-performance">
              {Object.entries(signalsBySymbol).map(([symbol, symbolSignals]) => {
                const stats = getPerformanceStats(symbolSignals);
                return (
                  <div key={symbol} className="symbol-stats">
                    <div className="symbol-header">
                      <span className="symbol-name">{symbol}</span>
                      <span className="signal-count">{stats.total}</span>
                    </div>
                    
                    <div className="recommendation-breakdown">
                      <div className="rec-stat buy">
                        <span className="rec-label">BUY</span>
                        <span className="rec-count">{stats.buy}</span>
                      </div>
                      <div className="rec-stat sell">
                        <span className="rec-label">SELL</span>
                        <span className="rec-count">{stats.sell}</span>
                      </div>
                      <div className="rec-stat hold">
                        <span className="rec-label">HOLD</span>
                        <span className="rec-count">{stats.hold}</span>
                      </div>
                    </div>
                    
                    <div className="avg-confidence">
                      <span className="confidence-label">Avg Confidence</span>
                      <span className="confidence-value">
                        {formatConfidence(stats.avgConfidence)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};