import React from 'react';
import { LiveStreamPanel } from '../components/LiveStreamPanel';
import { ChatWindow } from '../components/ChatWindow';
import { StreamControls } from '../components/StreamControls';
import { useWebSocketConnection } from '../hooks/useWebSocketConnection';
import { useSignalHistory } from '../hooks/useSignalHistory';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';
import './StockStreamPage.css';

interface StockStreamPageProps {
  symbol: string; // e.g., "BBAI", "UNH"
}

export const StockStreamPage: React.FC<StockStreamPageProps> = ({ symbol }) => {
  const { 
    connectionStatus, 
    signals, 
    isStreamActive,

    subscribeTo, 
    unsubscribeFrom,
    toggleStream,
    clearAllSignals
  } = useWebSocketConnection();
  
  const { signalHistory, addSignal } = useSignalHistory();
  const { nextEvent, loading: eventsLoading } = useUpcomingEvents(symbol);

  // Subscribe to the specific symbol on mount
  React.useEffect(() => {
    subscribeTo(symbol);
    return () => {
      unsubscribeFrom(symbol);
    };
  }, [symbol, subscribeTo, unsubscribeFrom]);

  // Add new signals to history
  React.useEffect(() => {
    if (signals.length > 0) {
      const latestSignal = signals[signals.length - 1];
      if (latestSignal && latestSignal.symbol === symbol) {
        addSignal(latestSignal);
      }
    }
  }, [signals, addSignal, symbol]);

  // Filter signals for this specific symbol
  const symbolSignals = signals.filter(signal => signal.symbol === symbol);
  const symbolHistory = signalHistory.filter(signal => signal.symbol === symbol);

  const getEventIcon = (eventType: string) => {
    const eventIcons: Record<string, string> = {
      'EARNINGS': '📊',
      'GUIDANCE': '🎯',
      'DIVIDEND': '💰',
      'SPLIT': '✂️',
      'FDA_APPROVAL': '🏥',
      'CONFERENCE': '🎤'
    };
    return eventIcons[eventType] || '📅';
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const timeStr = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    
    const dateStr = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
    
    if (diffDays === 0) {
      return `Today ${timeStr}`;
    } else if (diffDays === 1) {
      return `Tomorrow ${timeStr}`;
    } else if (diffDays <= 7) {
      return `${diffDays}d ${timeStr}`;
    } else {
      return `${dateStr} ${timeStr}`;
    }
  };

  return (
    <div className="stock-stream-page">
      <header className="stream-header">
        <div className="stock-info">
          <div className="stock-header-row">
            <h1 className="stock-symbol">{symbol}</h1>
            {nextEvent && (
              <div className="next-event-header">
                <span className="next-event-label">Next Event</span>
                <div className="next-event-info">
                  <span className="event-icon">{getEventIcon(nextEvent.type)}</span>
                  <span className="event-name">{nextEvent.description}</span>
                  <span className="event-time">{formatEventDate(nextEvent.date)}</span>
                  <span className={`event-priority ${nextEvent.importance.toLowerCase()}`}>
                    {nextEvent.importance}
                  </span>
                </div>
              </div>
            )}
          </div>
          <div className="stock-status">
            <span className="status-indicator">
              {connectionStatus === 'connected' ? '🟢' : '🔴'} 
              {connectionStatus === 'connected' ? 'Live' : 'Disconnected'}
            </span>
            <span className="signal-count">
              {symbolSignals.length} signals today
            </span>
          </div>
        </div>


        
        <StreamControls 
          isStreamActive={isStreamActive}
          onToggleStream={toggleStream}
          onClearSignals={clearAllSignals}
          connectionStatus={connectionStatus}
        />
      </header>
      
      <main className="stream-content">
        <div className="stream-panel">
          <LiveStreamPanel 
            signals={symbolSignals}
            connectionStatus={connectionStatus}
            isStreamActive={isStreamActive}
            subscribedSymbols={new Set([symbol])}
            title={`${symbol} Live Signals`}
          />
        </div>
        
        <div className="chat-panel">
          <ChatWindow 
            symbol={symbol}
            currentSignals={symbolSignals}
            signalHistory={symbolHistory}
            isConnected={connectionStatus === 'connected'}
          />
        </div>
      </main>
    </div>
  );
};