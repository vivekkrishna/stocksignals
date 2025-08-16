import React from 'react';
import { Signal } from '../types/Signal';
import { ConnectionStatus as ConnectionStatusType } from '../types/ConnectionStatus';
import { SignalCard } from './SignalCard';
import './LiveStreamPanel.css';

interface LiveStreamPanelProps {
  signals: Signal[];
  connectionStatus: ConnectionStatusType;
  isStreamActive?: boolean;
  subscribedSymbols?: Set<string>;
  title?: string;
}

export const LiveStreamPanel: React.FC<LiveStreamPanelProps> = ({
  signals,
  connectionStatus,
  isStreamActive = true,
  subscribedSymbols,
  title = "Live Trading Signals"
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll to show latest signal at top
  React.useEffect(() => {
    if (containerRef.current && signals.length > 0) {
      // Scroll to top to show the latest signal (which will be first in reversed array)
      containerRef.current.scrollTop = 0;
    }
  }, [signals]);

  if (connectionStatus === 'disconnected') {
    return (
      <div className="live-stream-panel">
        <div className="stream-header">
          <h2>{title}</h2>
          <span className="signal-count">Disconnected</span>
        </div>
        <div className="stream-content disconnected">
          <div className="disconnected-message">
            <h3>Connection Lost</h3>
            <p>Attempting to reconnect to signal stream...</p>
          </div>
        </div>
      </div>
    );
  }

  if (connectionStatus === 'connecting' || connectionStatus === 'reconnecting') {
    return (
      <div className="live-stream-panel">
        <div className="stream-header">
          <h2>{title}</h2>
          <span className="signal-count">Connecting...</span>
        </div>
        <div className="stream-content connecting">
          <div className="connecting-message">
            <div className="loading-spinner" aria-label="loading"></div>
            <p>Connecting to signal stream...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show stream paused state when connected but stream is inactive
  if (connectionStatus === 'connected' && !isStreamActive) {
    return (
      <div className="live-stream-panel">
        <div className="stream-header">
          <h2>{title}</h2>
          <span className="signal-count">Stream Paused</span>
        </div>
        <div className="stream-content paused">
          <div className="paused-message">
            <h3>Stream Paused</h3>
            <p>Signal streaming is currently disabled. Use the toggle above to resume.</p>
            <div className="paused-stats">
              <span>{signals.length} signal{signals.length !== 1 ? 's' : ''} received before pause</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="live-stream-panel">
      <div className="stream-header">
        <h2>{title}</h2>
        <span className="signal-count">
          {signals.length} signal{signals.length !== 1 ? 's' : ''}
        </span>
      </div>
      
      <div className="stream-content" ref={containerRef}>
        {signals.length === 0 ? (
          <div className="empty-state">
            <h3>Waiting for signals...</h3>
            <p>
              {subscribedSymbols && subscribedSymbols.size > 0 
                ? `Monitoring ${Array.from(subscribedSymbols).join(', ')} for trading opportunities`
                : 'Select stocks in the sidebar to start monitoring'
              }
            </p>
          </div>
        ) : (
          <div className="signals-list">
            {signals.slice().reverse().map((signal, index) => (
              <SignalCard 
                key={`${signal.symbol}-${signal.timestamp}-${index}`}
                signal={signal}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};