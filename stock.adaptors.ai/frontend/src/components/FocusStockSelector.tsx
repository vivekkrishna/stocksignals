import React, { useState } from 'react';
import './FocusStockSelector.css';

interface FocusStockSelectorProps {
  onStockSelection: (stocks: string[]) => void;
  onStockRemoval: (stock: string) => void;
}

const DEFAULT_FOCUS_STOCKS = ['AAPL', 'TSLA', 'NVDA'];
const AVAILABLE_STOCKS = [
  'AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL', 
  'AMZN', 'META', 'AMD', 'NFLX', 'SPY'
];

export const FocusStockSelector: React.FC<FocusStockSelectorProps> = ({
  onStockSelection,
  onStockRemoval
}) => {
  const [selectedStocks, setSelectedStocks] = useState<string[]>(DEFAULT_FOCUS_STOCKS);
  const [isAddingStock, setIsAddingStock] = useState(false);

  React.useEffect(() => {
    // Initialize with default stocks
    onStockSelection(DEFAULT_FOCUS_STOCKS);
  }, [onStockSelection]);

  const handleStockToggle = (stock: string) => {
    if (selectedStocks.includes(stock)) {
      // Remove stock
      const newStocks = selectedStocks.filter(s => s !== stock);
      setSelectedStocks(newStocks);
      onStockRemoval(stock);
    } else {
      // Add stock
      const newStocks = [...selectedStocks, stock];
      setSelectedStocks(newStocks);
      onStockSelection([stock]); // Only subscribe to the new stock
    }
  };

  const availableToAdd = AVAILABLE_STOCKS.filter(stock => !selectedStocks.includes(stock));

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
          disabled={availableToAdd.length === 0}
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

      {isAddingStock && availableToAdd.length > 0 && (
        <div className="available-stocks">
          <h4>Add Stock</h4>
          <div className="stock-options">
            {availableToAdd.map(stock => (
              <button
                key={stock}
                className="stock-chip available"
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

      <div className="selector-info">
        <p className="stock-count">
          {selectedStocks.length} of {AVAILABLE_STOCKS.length} stocks selected
        </p>
        <p className="selector-description">
          Select stocks to receive real-time trading signals
        </p>
      </div>
    </div>
  );
};