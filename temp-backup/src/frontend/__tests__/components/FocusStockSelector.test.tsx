import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FocusStockSelector } from '../../components/FocusStockSelector';

const mockOnStockSelection = jest.fn();
const mockOnStockRemoval = jest.fn();

describe('FocusStockSelector', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders with default focus stocks', () => {
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    expect(screen.getByText('Focus Stocks')).toBeInTheDocument();
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.getByText('TSLA')).toBeInTheDocument();
    expect(screen.getByText('NVDA')).toBeInTheDocument();
    expect(screen.getByText('3 of 10 stocks selected')).toBeInTheDocument();
    expect(screen.getByText('Select stocks to receive real-time trading signals')).toBeInTheDocument();
  });

  test('calls onStockSelection with default stocks on mount', () => {
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    expect(mockOnStockSelection).toHaveBeenCalledWith(['AAPL', 'TSLA', 'NVDA']);
  });

  test('shows add stock options when add button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    const addButton = screen.getByRole('button', { name: '+' });
    await user.click(addButton);
    
    expect(screen.getByText('Add Stock')).toBeInTheDocument();
    expect(screen.getByText('MSFT')).toBeInTheDocument();
    expect(screen.getByText('GOOGL')).toBeInTheDocument();
    expect(screen.getByText('AMZN')).toBeInTheDocument();
    
    // Should not show already selected stocks
    expect(screen.queryAllByText('AAPL')).toHaveLength(1); // Only the selected one
  });

  test('adds new stock when clicked from available options', async () => {
    const user = userEvent.setup();
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    // Clear the initial call
    mockOnStockSelection.mockClear();
    
    const addButton = screen.getByRole('button', { name: '+' });
    await user.click(addButton);
    
    const msftButton = screen.getByRole('button', { name: 'MSFT' });
    await user.click(msftButton);
    
    expect(mockOnStockSelection).toHaveBeenCalledWith(['MSFT']);
    expect(screen.getByText('4 of 10 stocks selected')).toBeInTheDocument();
    
    // Add stock options should be hidden after selection
    expect(screen.queryByText('Add Stock')).not.toBeInTheDocument();
  });

  test('removes stock when remove button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    // Find AAPL chip and its remove button
    const aaplChip = screen.getByText('AAPL').closest('.stock-chip');
    const removeButton = aaplChip?.querySelector('.remove-stock-btn');
    
    expect(removeButton).toBeInTheDocument();
    
    if (removeButton) {
      await user.click(removeButton);
    }
    
    expect(mockOnStockRemoval).toHaveBeenCalledWith('AAPL');
    expect(screen.getByText('2 of 10 stocks selected')).toBeInTheDocument();
  });

  test('hides add stock options when close button (×) is clicked', async () => {
    const user = userEvent.setup();
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    const addButton = screen.getByRole('button', { name: '+' });
    await user.click(addButton);
    
    expect(screen.getByText('Add Stock')).toBeInTheDocument();
    
    // Click the × button (same button, now shows ×)
    const closeButton = screen.getByRole('button', { name: '×' });
    await user.click(closeButton);
    
    expect(screen.queryByText('Add Stock')).not.toBeInTheDocument();
  });

  test('disables add button when all stocks are selected', async () => {
    const user = userEvent.setup();
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    // Add all remaining stocks
    const addButton = screen.getByRole('button', { name: '+' });
    
    // Add stocks one by one until all are selected
    const availableStocks = ['MSFT', 'GOOGL', 'AMZN', 'META', 'AMD', 'NFLX', 'SPY'];
    
    for (const stock of availableStocks) {
      await user.click(addButton);
      const stockButton = screen.getByRole('button', { name: stock });
      await user.click(stockButton);
    }
    
    expect(screen.getByText('10 of 10 stocks selected')).toBeInTheDocument();
    
    // Add button should be disabled
    const finalAddButton = screen.getByRole('button', { name: '+' });
    expect(finalAddButton).toBeDisabled();
  });

  test('updates stock count correctly as stocks are added and removed', async () => {
    const user = userEvent.setup();
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    // Initial state: 3 stocks
    expect(screen.getByText('3 of 10 stocks selected')).toBeInTheDocument();
    
    // Add one stock
    const addButton = screen.getByRole('button', { name: '+' });
    await user.click(addButton);
    const msftButton = screen.getByRole('button', { name: 'MSFT' });
    await user.click(msftButton);
    
    expect(screen.getByText('4 of 10 stocks selected')).toBeInTheDocument();
    
    // Remove one stock
    const aaplChip = screen.getByText('AAPL').closest('.stock-chip');
    const removeButton = aaplChip?.querySelector('.remove-stock-btn');
    if (removeButton) {
      await user.click(removeButton);
    }
    
    expect(screen.getByText('3 of 10 stocks selected')).toBeInTheDocument();
  });

  test('handles keyboard navigation for accessibility', async () => {
    render(
      <FocusStockSelector 
        onStockSelection={mockOnStockSelection}
        onStockRemoval={mockOnStockRemoval}
      />
    );
    
    const addButton = screen.getByRole('button', { name: '+' });
    
    // Should be focusable
    addButton.focus();
    expect(addButton).toHaveFocus();
    
    // Should respond to Enter key
    fireEvent.keyDown(addButton, { key: 'Enter' });
    expect(screen.getByText('Add Stock')).toBeInTheDocument();
  });
});