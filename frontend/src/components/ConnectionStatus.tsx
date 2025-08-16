import React from 'react';
import { ConnectionStatus as ConnectionStatusType } from '../types/ConnectionStatus';
import './ConnectionStatus.css';

interface ConnectionStatusProps {
  status: ConnectionStatusType;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ status }) => {
  const getStatusConfig = (status: ConnectionStatusType) => {
    switch (status) {
      case 'connected':
        return {
          color: '#00d4aa',
          text: 'Connected',
          icon: '●',
          description: 'Receiving live signals'
        };
      case 'connecting':
        return {
          color: '#ffa657',
          text: 'Connecting',
          icon: '◐',
          description: 'Establishing connection'
        };
      case 'reconnecting':
        return {
          color: '#ffa657',
          text: 'Reconnecting',
          icon: '◑',
          description: 'Attempting to reconnect'
        };
      case 'disconnected':
        return {
          color: '#f85149',
          text: 'Disconnected',
          icon: '○',
          description: 'No connection to signal stream'
        };
      default:
        return {
          color: '#8b949e',
          text: 'Unknown',
          icon: '?',
          description: 'Connection status unknown'
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <div className="connection-status">
      <div className="status-indicator">
        <span 
          className={`status-icon ${status}`}
          style={{ color: config.color }}
        >
          {config.icon}
        </span>
        <div className="status-text">
          <span className="status-label" style={{ color: config.color }}>
            {config.text}
          </span>
          <span className="status-description">
            {config.description}
          </span>
        </div>
      </div>
    </div>
  );
};