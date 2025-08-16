import React from 'react';
import { Signal } from '../types/Signal';
import './SignalCard.css';

interface SignalCardProps {
  signal: Signal;
}

export const SignalCard: React.FC<SignalCardProps> = ({ signal }) => {
  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation.toUpperCase()) {
      case 'BUY':
        return '#00d4aa';
      case 'SELL':
        return '#f85149';
      case 'HOLD':
        return '#ffa657';
      default:
        return '#8b949e';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return '#00d4aa';
    if (confidence >= 0.6) return '#ffa657';
    return '#f85149';
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatConfidence = (confidence: number) => {
    return `${Math.round(confidence * 100)}%`;
  };

  const getSourceUrl = (source: string) => {
    const sourceUrls: Record<string, string> = {
      'Benzinga': 'https://www.benzinga.com',
      'Alpha Vantage': 'https://www.alphavantage.co',
      'Yahoo Finance': 'https://finance.yahoo.com',
      'MarketWatch': 'https://www.marketwatch.com',
      'Bloomberg': 'https://www.bloomberg.com',
      'Reuters': 'https://www.reuters.com',
      'CNBC': 'https://www.cnbc.com',
      'Seeking Alpha': 'https://seekingalpha.com',
      'Financial Modeling Prep': 'https://financialmodelingprep.com'
    };
    
    return sourceUrls[source] || '#';
  };

  return (
    <div className="signal-card">
      <div className="signal-header">
        <div className="signal-symbol-section">
          <span className="signal-symbol">{signal.symbol}</span>
          <span 
            className="signal-recommendation"
            style={{ color: getRecommendationColor(signal.recommendation) }}
          >
            {signal.recommendation.toUpperCase()}
          </span>
        </div>
        
        <div className="signal-meta">
          <span 
            className="signal-confidence"
            style={{ color: getConfidenceColor(signal.confidence) }}
          >
            {formatConfidence(signal.confidence)}
          </span>
          <span className="signal-timestamp">
            {formatTimestamp(signal.timestamp)}
          </span>
        </div>
      </div>
      
      {signal.reasoning && (
        <div className="signal-reasoning">
          <p>{signal.reasoning}</p>
        </div>
      )}
      
      <div className="signal-footer">
        <div className="signal-indicators">
          <span className="signal-type">
            {signal.type || 'INSTANT'}
          </span>
        </div>
        
        {signal.source && (
          <a 
            href={getSourceUrl(signal.source)} 
            target="_blank" 
            rel="noopener noreferrer"
            className="signal-source-link"
          >
            {signal.source}
          </a>
        )}
      </div>
    </div>
  );
};