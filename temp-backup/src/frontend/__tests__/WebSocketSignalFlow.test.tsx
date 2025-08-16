import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { Signal } from '../types/Signal';

// Mock WebSocket
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = MockWebSocket.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(public url: string) {
    this.readyState = MockWebSocket.CONNECTING;
    
    // Simulate connection opening after a short delay using fake timers
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN;
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    }, 100);
  }

  send(data: string) {
    // Mock send - silently succeed if connected, otherwise do nothing
    if (this.readyState === MockWebSocket.OPEN) {
      console.log('WebSocket send:', data);
    }
  }

  close() {
    this.readyState = MockWebSocket.CLOSED;
    if (this.onclose) {
      this.onclose(new CloseEvent('close'));
    }
  }

  // Helper method to simulate receiving a message
  simulateMessage(data: any) {
    if (this.onmessage && this.readyState === MockWebSocket.OPEN) {
      this.onmessage(new MessageEvent('message', {
        data: JSON.stringify(data)
      }));
    }
  }
}

// Store reference to mock instance for testing
let mockWebSocketInstance: MockWebSocket | null = null;

// Mock WebSocket globally
(global as any).WebSocket = jest.fn().mockImplementation((url: string) => {
  mockWebSocketInstance = new MockWebSocket(url);
  return mockWebSocketInstance;
});

describe.skip('WebSocket Signal Flow Integration', () => {
  beforeEach(() => {
    mockWebSocketInstance = null;
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (mockWebSocketInstance) {
      mockWebSocketInstance.close();
    }
  });

  test('should render app with initial connecting state', () => {
    render(<App />);
    
    // Should show connecting state initially
    expect(screen.getByText('Connecting')).toBeInTheDocument();
    expect(screen.getByText('Establishing connection')).toBeInTheDocument();
    
    // Should show focus stocks selector
    expect(screen.getByText('Focus Stocks')).toBeInTheDocument();
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.getByText('TSLA')).toBeInTheDocument();
    expect(screen.getByText('NVDA')).toBeInTheDocument();
  });

  test('should display focus stocks selector with default stocks', async () => {
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Check default focus stocks are displayed
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.getByText('TSLA')).toBeInTheDocument();
    expect(screen.getByText('NVDA')).toBeInTheDocument();
    
    // Check focus stocks header
    expect(screen.getByText('Focus Stocks')).toBeInTheDocument();
    expect(screen.getByText('3 of 10 stocks selected')).toBeInTheDocument();
  });

  test('should receive and display trading signal via WebSocket', async () => {
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Simulate receiving a trading signal
    const mockSignal: Signal = {
      symbol: 'AAPL',
      recommendation: 'BUY',
      confidence: 0.87,
      reasoning: 'Earnings beat expectations by 4.7%, strong guidance provided',
      timestamp: new Date().toISOString(),
      type: 'INSTANT',
      source: 'Benzinga'
    };

    act(() => {
      if (mockWebSocketInstance) {
        mockWebSocketInstance.simulateMessage({
          type: 'signal',
          data: mockSignal
        });
      }
    });

    // Check that signal appears in the live stream
    await waitFor(() => {
      expect(screen.getByText('AAPL')).toBeInTheDocument();
      expect(screen.getByText('BUY')).toBeInTheDocument();
      expect(screen.getByText('87%')).toBeInTheDocument();
      expect(screen.getByText('Earnings beat expectations by 4.7%, strong guidance provided')).toBeInTheDocument();
    });

    // Check signal count updated
    expect(screen.getByText('1 signal')).toBeInTheDocument();
  });

  test('should handle multiple signals and update signal history', async () => {
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Send multiple signals
    const signals: Signal[] = [
      {
        symbol: 'AAPL',
        recommendation: 'BUY',
        confidence: 0.87,
        reasoning: 'Earnings beat expectations',
        timestamp: new Date().toISOString(),
        type: 'INSTANT'
      },
      {
        symbol: 'TSLA',
        recommendation: 'SELL',
        confidence: 0.72,
        reasoning: 'Production concerns raised',
        timestamp: new Date(Date.now() + 1000).toISOString(),
        type: 'INSTANT'
      },
      {
        symbol: 'NVDA',
        recommendation: 'HOLD',
        confidence: 0.65,
        reasoning: 'Mixed technical indicators',
        timestamp: new Date(Date.now() + 2000).toISOString(),
        type: 'COMPREHENSIVE'
      }
    ];

    // Send signals one by one
    for (const signal of signals) {
      act(() => {
        if (mockWebSocketInstance) {
          mockWebSocketInstance.simulateMessage({
            type: 'signal',
            data: signal
          });
        }
      });
    }

    // Check all signals appear
    await waitFor(() => {
      expect(screen.getByText('3 signals')).toBeInTheDocument();
    });

    // Check signal history shows total count
    expect(screen.getByText('3')).toBeInTheDocument(); // Total signals count
    expect(screen.getByText('Total Signals')).toBeInTheDocument();
  });

  test('should allow adding and removing focus stocks', async () => {
    const user = userEvent.setup();
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Click add stock button
    const addButton = screen.getByRole('button', { name: '+' });
    await user.click(addButton);
    
    // Should show available stocks
    await waitFor(() => {
      expect(screen.getByText('Add Stock')).toBeInTheDocument();
    });
    
    // Add MSFT
    const msftButton = screen.getByRole('button', { name: 'MSFT' });
    await user.click(msftButton);
    
    // Check MSFT was added
    expect(screen.getByText('4 of 10 stocks selected')).toBeInTheDocument();
    
    // Remove AAPL
    const aaplChip = screen.getByText('AAPL').closest('.stock-chip');
    const removeButton = aaplChip?.querySelector('.remove-stock-btn');
    if (removeButton) {
      await user.click(removeButton);
    }
    
    // Check AAPL was removed
    await waitFor(() => {
      expect(screen.getByText('3 of 10 stocks selected')).toBeInTheDocument();
    });
  });

  test('should handle WebSocket disconnection and show appropriate status', async () => {
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Simulate disconnection
    act(() => {
      if (mockWebSocketInstance) {
        mockWebSocketInstance.close();
      }
    });
    
    // Should show disconnected state
    await waitFor(() => {
      expect(screen.getByText('Disconnected')).toBeInTheDocument();
      expect(screen.getByText('No connection to signal stream')).toBeInTheDocument();
    });
    
    // Live stream should show disconnected message
    expect(screen.getByText('Connection Lost')).toBeInTheDocument();
    expect(screen.getByText('Attempting to reconnect to signal stream...')).toBeInTheDocument();
  });

  test('should expand and collapse signal history', async () => {
    const user = userEvent.setup();
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Send a signal first
    const mockSignal: Signal = {
      symbol: 'AAPL',
      recommendation: 'BUY',
      confidence: 0.87,
      reasoning: 'Test signal',
      timestamp: new Date().toISOString(),
      type: 'INSTANT'
    };

    act(() => {
      if (mockWebSocketInstance) {
        mockWebSocketInstance.simulateMessage({
          type: 'signal',
          data: mockSignal
        });
      }
    });
    
    // Find and click expand button in signal history
    const expandButton = screen.getAllByRole('button', { name: '+' }).find((button: HTMLElement) => 
      button.closest('.signal-history')
    );
    
    if (expandButton) {
      await user.click(expandButton);
      
      // Should show detailed history
      await waitFor(() => {
        expect(screen.getByText('Avg Confidence')).toBeInTheDocument();
      });
    }
  });

  test('should handle WebSocket errors gracefully', async () => {
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Simulate WebSocket error
    act(() => {
      if (mockWebSocketInstance && mockWebSocketInstance.onerror) {
        mockWebSocketInstance.onerror(new Event('error'));
      }
    });
    
    // Should handle error gracefully and show disconnected state
    await waitFor(() => {
      expect(screen.getByText('Disconnected')).toBeInTheDocument();
    });
  });

  test('should filter signals by confidence and display appropriate styling', async () => {
    render(<App />);
    
    // Wait for connection
    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });
    
    // Send signals with different confidence levels
    const highConfidenceSignal: Signal = {
      symbol: 'AAPL',
      recommendation: 'BUY',
      confidence: 0.95,
      reasoning: 'High confidence signal',
      timestamp: new Date().toISOString(),
      type: 'INSTANT'
    };
    
    const lowConfidenceSignal: Signal = {
      symbol: 'TSLA',
      recommendation: 'SELL',
      confidence: 0.45,
      reasoning: 'Low confidence signal',
      timestamp: new Date(Date.now() + 1000).toISOString(),
      type: 'INSTANT'
    };

    act(() => {
      if (mockWebSocketInstance) {
        mockWebSocketInstance.simulateMessage({
          type: 'signal',
          data: highConfidenceSignal
        });
        mockWebSocketInstance.simulateMessage({
          type: 'signal',
          data: lowConfidenceSignal
        });
      }
    });

    // Check both signals appear with correct confidence
    await waitFor(() => {
      expect(screen.getByText('95%')).toBeInTheDocument();
      expect(screen.getByText('45%')).toBeInTheDocument();
    });
  });
});