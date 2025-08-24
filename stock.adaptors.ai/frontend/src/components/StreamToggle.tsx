import React from 'react';
import './StreamToggle.css';

interface StreamToggleProps {
  isStreamActive: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export const StreamToggle: React.FC<StreamToggleProps> = ({ 
  isStreamActive, 
  onToggle, 
  disabled = false 
}) => {
  return (
    <div className="stream-toggle">
      <label className="toggle-label">
        <span className="toggle-text">
          Live Stream: {isStreamActive ? 'ON' : 'OFF'}
        </span>
        <button
          className={`toggle-button ${isStreamActive ? 'active' : 'inactive'} ${disabled ? 'disabled' : ''}`}
          onClick={onToggle}
          disabled={disabled}
          aria-label={`Turn stream ${isStreamActive ? 'off' : 'on'}`}
        >
          <div className="toggle-slider">
            <div className="toggle-knob" />
          </div>
          <span className="toggle-status">
            {isStreamActive ? 'ON' : 'OFF'}
          </span>
        </button>
      </label>
      <div className="toggle-description">
        {isStreamActive 
          ? 'Receiving live trading signals' 
          : 'Signal stream paused'
        }
      </div>
    </div>
  );
};