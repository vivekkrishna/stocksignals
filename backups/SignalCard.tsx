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

  const getSourceUrl = (source: string, symbol: string) => {
    const sourceKey = source.toLowerCase().replace(/\s+/g, '');
    
    const sourceUrls: Record<string, string> = {
      'benzinga': `https://www.benzinga.com/quote/${symbol}`,
      'yahoofinance': `https://finance.yahoo.com/quote/${symbol}`,
      'marketwatch': `https://www.marketwatch.com/investing/stock/${symbol}`,
      'alphavantage': `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}`,
      'bloomberg': `https://www.bloomberg.com/quote/${symbol}:US`,
      'reuters': `https://www.reuters.com/companies/${symbol}.O`,
      'cnbc': `https://www.cnbc.com/quotes/${symbol}`,
      'seekingalpha': `https://seekingalpha.com/symbol/${symbol}`,
      'morningstar': `https://www.morningstar.com/stocks/xnas/${symbol.toLowerCase()}`,
      'finviz': `https://finviz.com/quote.ashx?t=${symbol}`
    };
    
    return sourceUrls[sourceKey] || `https://www.google.com/search?q=${symbol}+stock+${source}`;
  };

  const getSourceIcon = (source: string) => {
    const sourceKey = source.toLowerCase().replace(/\s+/g, '');
    
    const sourceIcons: Record<string, string> = {
      'benzinga': '📰',
      'yahoofinance': '💹',
      'marketwatch': '📊',
      'alphavantage': '📈',
      'bloomberg': '💼',
      'reuters': '🌐',
      'cnbc': '📺',
      'seekingalpha': '🔍',
      'morningstar': '⭐',
      'finviz': '📋'
    };
    
    return sourceIcons[sourceKey] || '🔗';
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
          {signal.price && (
            <div className="signal-price-section">
              <div className="price-header">
                <span className="price-label">Price at Signal</span>
                <span className="signal-price">${signal.price.toFixed(2)}</span>
              </div>
              {signal.change !== undefined && (
                <span 
                  className={`signal-change ${signal.change >= 0 ? 'positive' : 'negative'}`}
                >
                  {signal.change >= 0 ? '+' : ''}${signal.change.toFixed(2)}
                  {signal.changePercent !== undefined && (
                    <span className="change-percent">
                      ({signal.changePercent >= 0 ? '+' : ''}{signal.changePercent.toFixed(2)}%)
                    </span>
                  )}
                </span>
              )}
            </div>
          )}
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
          <div className="signal-source-section">
            <span className="source-label">Source:</span>
            <a
              href={getSourceUrl(signal.source, signal.symbol)}
              target="_blank"
              rel="noopener noreferrer"
              className="signal-source-link"
              title={`View ${signal.symbol} on ${signal.source}`}
            >
              <span className="source-icon">{getSourceIcon(signal.source)}</span>
              <span className="source-name">{signal.source}</span>
              <span className="external-link-icon">↗</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};