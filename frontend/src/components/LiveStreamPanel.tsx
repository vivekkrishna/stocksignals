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
  title = "Live Signals"
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll to latest signal
  React.useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [signals]);

  if (connectionStatus === 'disconnected') {
    return (
      <div className="live-stream-panel">
        <div className="stream-header">
          <h2>Live Trading Signals</h2>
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
          <h2>Live Trading Signals</h2>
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

  return (
    <div className="live-stream-panel">
      <div className="stream-header">
        <h2>Live Trading Signals</h2>
        <span className="signal-count">
          {signals.length} signal{signals.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="stream-content" ref={containerRef}>
        {signals.length === 0 ? (
          <div className="empty-state">
            <h3>Waiting for signals...</h3>
            <p>Monitoring your focus stocks for trading opportunities</p>
          </div>
        ) : (
          <div className="signals-list">
            {signals.map((signal, index) => (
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