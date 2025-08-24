import React from 'react';
import { ConnectionStatus } from '../types/ConnectionStatus';
import './StreamControls.css';

interface StreamControlsProps {
  isStreamActive: boolean;
  onToggleStream: () => void;
  onClearSignals: () => void;
  connectionStatus: ConnectionStatus;
}

export const StreamControls: React.FC<StreamControlsProps> = ({
  isStreamActive,
  onToggleStream,
  onClearSignals,
  connectionStatus
}) => {
  return (
    <div className="stream-controls">
      <button
        className={`control-btn stream-toggle ${isStreamActive ? 'active' : 'inactive'}`}
        onClick={onToggleStream}
        disabled={connectionStatus === 'disconnected'}
        aria-label={`Turn stream ${isStreamActive ? 'off' : 'on'}`}
      >
        <div className="toggle-icon">
          {isStreamActive ? '⏸️' : '▶️'}
        </div>
        <span className="toggle-text">
          {isStreamActive ? 'Pause Stream' : 'Resume Stream'}
        </span>
      </button>

      <button
        className="control-btn clear-btn"
        onClick={onClearSignals}
        disabled={connectionStatus === 'disconnected'}
        aria-label="Clear all signals"
      >
        <div className="btn-icon">🗑️</div>
        <span className="btn-text">Clear</span>
      </button>

      <div className="connection-indicator">
        <div className={`connection-dot ${connectionStatus}`}></div>
        <span className="connection-text">
          {connectionStatus === 'connected' && 'Connected'}
          {connectionStatus === 'connecting' && 'Connecting...'}
          {connectionStatus === 'reconnecting' && 'Reconnecting...'}
          {connectionStatus === 'disconnected' && 'Disconnected'}
        </span>
      </div>
    </div>
  );
};