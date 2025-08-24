import React from 'react';

interface DebugPanelProps {
  subscribedSymbols: Set<string>;
  signalCount: number;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({ 
  subscribedSymbols, 
  signalCount 
}) => {
  if (process.env.NODE_ENV === 'production') {
    return null; // Don't show in production
  }

  return (
    <div style={{
      position: 'fixed',
      top: '10px',
      right: '10px',
      background: '#1a1f2e',
      border: '1px solid #30363d',
      borderRadius: '6px',
      padding: '12px',
      fontSize: '12px',
      color: '#f0f6fc',
      zIndex: 1000,
      minWidth: '200px'
    }}>
      <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
        🐛 Debug Info
      </div>
      <div>
        <strong>Subscribed:</strong> {subscribedSymbols.size > 0 ? Array.from(subscribedSymbols).join(', ') : 'None'}
      </div>
      <div>
        <strong>Signals:</strong> {signalCount}
      </div>
      <div style={{ fontSize: '10px', color: '#8b949e', marginTop: '4px' }}>
        Check console for detailed logs
      </div>
    </div>
  );
};