import React from 'react';
import { LiveStreamPanel } from './components/LiveStreamPanel';
import { FocusStockSelector } from './components/FocusStockSelector';
import { ConnectionStatus } from './components/ConnectionStatus';
import { SignalHistory } from './components/SignalHistory';
import { useWebSocketConnection } from './hooks/useWebSocketConnection';
import { useSignalHistory } from './hooks/useSignalHistory';
import './App.css';

const App: React.FC = () => {
  const { 
    connectionStatus, 
    signals, 
    connect, 
    disconnect, 
    subscribeTo, 
    unsubscribeFrom 
  } = useWebSocketConnection();
  
  const { signalHistory, addSignal } = useSignalHistory();

  // Add new signals to history
  React.useEffect(() => {
    if (signals.length > 0) {
      const latestSignal = signals[signals.length - 1];
      if (latestSignal) {
        addSignal(latestSignal);
      }
    }
  }, [signals, addSignal]);

  const handleStockSelection = (stocks: string[]) => {
    // Subscribe to new stocks
    stocks.forEach(stock => subscribeTo(stock));
  };

  const handleStockRemoval = (stock: string) => {
    unsubscribeFrom(stock);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Stock Trading Assistant</h1>
        <ConnectionStatus status={connectionStatus} />
      </header>
      
      <main className="app-main">
        <div className="app-sidebar">
          <FocusStockSelector 
            onStockSelection={handleStockSelection}
            onStockRemoval={handleStockRemoval}
          />
          <SignalHistory signals={signalHistory} />
        </div>
        
        <div className="app-content">
          <LiveStreamPanel 
            signals={signals}
            connectionStatus={connectionStatus}
          />
        </div>
      </main>
    </div>
  );
};

export default App;