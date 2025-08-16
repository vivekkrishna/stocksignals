import React, { useState } from 'react';
import './FocusStockSelector.css';

interface FocusStockSelectorProps {
  onStockSelection: (stocks: string[]) => void;
  onStockRemoval?: (stock: string) => void; // Make optional since we'll use onStockSelection for everything
}

const DEFAULT_FOCUS_STOCKS = ['AAPL', 'TSLA', 'NVDA'];
const SUGGESTED_STOCKS = [
  'MSFT', 'GOOGL', 'AMZN', 'META', 'AMD', 'NFLX', 'SPY'
];

export const FocusStockSelector: React.FC<FocusStockSelectorProps> = ({
  onStockSelection,
  onStockRemoval
}) => {
  const [selectedStocks, setSelectedStocks] = useState<string[]>(DEFAULT_FOCUS_STOCKS);
  const [isAddingStock, setIsAddingStock] = useState(false);
  const [customSymbol, setCustomSymbol] = useState('');

  React.useEffect(() => {
    // Initialize with default stocks
    onStockSelection(DEFAULT_FOCUS_STOCKS);
  }, [onStockSelection]);

  const handleStockToggle = (stock: string) => {
    let newStocks: string[];
    
    if (selectedStocks.includes(stock)) {
      // Remove stock
      newStocks = selectedStocks.filter(s => s !== stock);
      console.log(`🗑️ FocusStockSelector: Removing ${stock}, new list:`, newStocks);
    } else {
      // Add stock
      newStocks = [...selectedStocks, stock];
      console.log(`➕ FocusStockSelector: Adding ${stock}, new list:`, newStocks);
    }
    
    setSelectedStocks(newStocks);
    console.log('🎯 FocusStockSelector: Calling onStockSelection with:', newStocks);
    onStockSelection(newStocks); // Pass the complete list
    
    // Also call onStockRemoval if provided (for backward compatibility)
    if (selectedStocks.includes(stock) && onStockRemoval) {
      onStockRemoval(stock);
    }
  };

  const handleCustomSymbolAdd = () => {
    const symbol = customSymbol.trim().toUpperCase();
    
    // Validate symbol format (basic validation)
    if (!symbol || symbol.length < 1 || symbol.length > 5) {
      alert('Please enter a valid stock symbol (1-5 characters)');
      return;
    }
    
    // Check if already selected
    if (selectedStocks.includes(symbol)) {
      alert(`${symbol} is already in your focus stocks`);
      setCustomSymbol('');
      return;
    }
    
    // Add the custom symbol
    const newStocks = [...selectedStocks, symbol];
    setSelectedStocks(newStocks);
    onStockSelection(newStocks); // Pass the complete list
    setCustomSymbol('');
    setIsAddingStock(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCustomSymbolAdd();
    }
  };

  const suggestedStocks = SUGGESTED_STOCKS.filter(stock => !selectedStocks.includes(stock));

  return (
    <div className="focus-stock-selector">
      <div className="selector-header">
        <h3>Focus Stocks</h3>
        <button 
          className="add-stock-btn"
          onClick={() => setIsAddingStock(!isAddingStock)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsAddingStock(!isAddingStock);
            }
          }}
        >
          {isAddingStock ? '×' : '+'}
        </button>
      </div>

      <div className="selected-stocks">
        {selectedStocks.map(stock => (
          <div key={stock} className="stock-chip selected">
            <span className="stock-symbol">{stock}</span>
            <button 
              className="remove-stock-btn"
              onClick={() => handleStockToggle(stock)}
              aria-label={`Remove ${stock}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {isAddingStock && (
        <div className="add-stock-section">
          <div className="custom-symbol-input">
            <h4>Add Any Stock Symbol</h4>
            <div className="input-group">
              <input
                type="text"
                value={customSymbol}
                onChange={(e) => setCustomSymbol(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter symbol (e.g., AAPL, TSLA)"
                className="symbol-input"
                maxLength={5}
                autoFocus
              />
              <button
                onClick={handleCustomSymbolAdd}
                className="add-symbol-btn"
                disabled={!customSymbol.trim()}
              >
                Add
              </button>
            </div>
          </div>
          
          {suggestedStocks.length > 0 && (
            <div className="suggested-stocks">
              <h4>Popular Stocks</h4>
              <div className="stock-options">
                {suggestedStocks.map(stock => (
                  <button
                    key={stock}
                    className="stock-chip suggested"
                    onClick={() => {
                      handleStockToggle(stock);
                      setIsAddingStock(false);
                    }}
                  >
                    {stock}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="selector-info">
        <p className="stock-count">
          {selectedStocks.length} stocks selected
        </p>
        <p className="selector-description">
          Add any stock symbol to receive real-time trading signals
        </p>
      </div>
    </div>
  );
};