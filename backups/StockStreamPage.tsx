import React from 'react';
import { LiveStreamPanel } from '../components/LiveStreamPanel';
import { ChatWindow } from '../components/ChatWindow';
import { StreamControls } from '../components/StreamControls';
import { useWebSocketConnection } from '../hooks/useWebSocketConnection';
import { useSignalHistory } from '../hooks/useSignalHistory';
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

  return (
    <div className="stock-stream-page">
      <header className="stream-header">
        <div className="stock-info">
          <div className="stock-header-row">
            <h1 className="stock-symbol">{symbol}</h1>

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