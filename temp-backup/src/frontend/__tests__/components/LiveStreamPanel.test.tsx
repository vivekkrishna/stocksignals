import React from 'react';
import { render, screen } from '@testing-library/react';
import { LiveStreamPanel } from '../../components/LiveStreamPanel';
import { Signal } from '../../types/Signal';

const mockSignals: Signal[] = [
  {
    symbol: 'AAPL',
    recommendation: 'BUY',
    confidence: 0.87,
    reasoning: 'Earnings beat expectations by 4.7%',
    timestamp: '2024-01-15T10:30:00Z',
    type: 'INSTANT',
    source: 'Benzinga'
  },
  {
    symbol: 'TSLA',
    recommendation: 'SELL',
    confidence: 0.72,
    reasoning: 'Production concerns raised in quarterly report',
    timestamp: '2024-01-15T10:31:00Z',
    type: 'COMPREHENSIVE',
    source: 'Alpha Vantage'
  }
];

describe('LiveStreamPanel', () => {
  test('renders connecting state correctly', () => {
    render(<LiveStreamPanel signals={[]} connectionStatus="connecting" />);
    
    expect(screen.getByText('Live Trading Signals')).toBeInTheDocument();
    expect(screen.getByText('Connecting...')).toBeInTheDocument();
    expect(screen.getByText('Connecting to signal stream...')).toBeInTheDocument();
    expect(screen.getByRole('generic', { name: /loading/i })).toBeInTheDocument();
  });

  test('renders disconnected state correctly', () => {
    render(<LiveStreamPanel signals={[]} connectionStatus="disconnected" />);
    
    expect(screen.getByText('Live Trading Signals')).toBeInTheDocument();
    expect(screen.getByText('Disconnected')).toBeInTheDocument();
    expect(screen.getByText('Connection Lost')).toBeInTheDocument();
    expect(screen.getByText('Attempting to reconnect to signal stream...')).toBeInTheDocument();
  });

  test('renders empty state when connected but no signals', () => {
    render(<LiveStreamPanel signals={[]} connectionStatus="connected" />);
    
    expect(screen.getByText('Live Trading Signals')).toBeInTheDocument();
    expect(screen.getByText('0 signals')).toBeInTheDocument();
    expect(screen.getByText('Waiting for signals...')).toBeInTheDocument();
    expect(screen.getByText('Monitoring your focus stocks for trading opportunities')).toBeInTheDocument();
  });

  test('renders signals correctly when connected', () => {
    render(<LiveStreamPanel signals={mockSignals} connectionStatus="connected" />);
    
    expect(screen.getByText('Live Trading Signals')).toBeInTheDocument();
    expect(screen.getByText('2 signals')).toBeInTheDocument();
    
    // Check first signal
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.getByText('BUY')).toBeInTheDocument();
    expect(screen.getByText('87%')).toBeInTheDocument();
    expect(screen.getByText('Earnings beat expectations by 4.7%')).toBeInTheDocument();
    
    // Check second signal
    expect(screen.getByText('TSLA')).toBeInTheDocument();
    expect(screen.getByText('SELL')).toBeInTheDocument();
    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(screen.getByText('Production concerns raised in quarterly report')).toBeInTheDocument();
  });

  test('handles singular vs plural signal count correctly', () => {
    const singleSignal = mockSignals[0];
    if (!singleSignal) {
      throw new Error('Mock signal not found');
    }
    
    const { rerender } = render(<LiveStreamPanel signals={[singleSignal]} connectionStatus="connected" />);
    expect(screen.getByText('1 signal')).toBeInTheDocument();
    
    rerender(<LiveStreamPanel signals={mockSignals} connectionStatus="connected" />);
    expect(screen.getByText('2 signals')).toBeInTheDocument();
  });

  test('renders reconnecting state correctly', () => {
    render(<LiveStreamPanel signals={[]} connectionStatus="reconnecting" />);
    
    expect(screen.getByText('Live Trading Signals')).toBeInTheDocument();
    expect(screen.getByText('Connecting...')).toBeInTheDocument();
    expect(screen.getByText('Connecting to signal stream...')).toBeInTheDocument();
  });
});