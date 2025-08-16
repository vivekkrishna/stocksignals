import React from 'react';
import { render, screen } from '@testing-library/react';
import { SignalCard } from '../../components/SignalCard';
import { Signal } from '../../types/Signal';

const mockBuySignal: Signal = {
  symbol: 'AAPL',
  recommendation: 'BUY',
  confidence: 0.87,
  reasoning: 'Earnings beat expectations by 4.7%, strong guidance provided',
  timestamp: '2024-01-15T10:30:00Z',
  type: 'INSTANT',
  source: 'Benzinga'
};

const mockSellSignal: Signal = {
  symbol: 'TSLA',
  recommendation: 'SELL',
  confidence: 0.72,
  reasoning: 'Production concerns raised in quarterly report',
  timestamp: '2024-01-15T14:45:30Z',
  type: 'COMPREHENSIVE',
  source: 'Alpha Vantage'
};

const mockHoldSignal: Signal = {
  symbol: 'NVDA',
  recommendation: 'HOLD',
  confidence: 0.65,
  reasoning: 'Mixed technical indicators, awaiting clearer direction',
  timestamp: '2024-01-15T09:15:45Z'
};

describe('SignalCard', () => {
  test('renders BUY signal correctly', () => {
    render(<SignalCard signal={mockBuySignal} />);
    
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.getByText('BUY')).toBeInTheDocument();
    expect(screen.getByText('87%')).toBeInTheDocument();
    expect(screen.getByText('Earnings beat expectations by 4.7%, strong guidance provided')).toBeInTheDocument();
    expect(screen.getByText('INSTANT')).toBeInTheDocument();
    expect(screen.getByText('Benzinga')).toBeInTheDocument();
  });

  test('renders SELL signal correctly', () => {
    render(<SignalCard signal={mockSellSignal} />);
    
    expect(screen.getByText('TSLA')).toBeInTheDocument();
    expect(screen.getByText('SELL')).toBeInTheDocument();
    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(screen.getByText('Production concerns raised in quarterly report')).toBeInTheDocument();
    expect(screen.getByText('COMPREHENSIVE')).toBeInTheDocument();
    expect(screen.getByText('Alpha Vantage')).toBeInTheDocument();
  });

  test('renders HOLD signal correctly', () => {
    render(<SignalCard signal={mockHoldSignal} />);
    
    expect(screen.getByText('NVDA')).toBeInTheDocument();
    expect(screen.getByText('HOLD')).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();
    expect(screen.getByText('Mixed technical indicators, awaiting clearer direction')).toBeInTheDocument();
  });

  test('formats timestamp correctly', () => {
    render(<SignalCard signal={mockBuySignal} />);
    
    // Should format as HH:MM:SS - check for the pattern rather than exact time due to timezone differences
    const timestampElement = screen.getByText(/^\d{2}:\d{2}:\d{2}$/);
    expect(timestampElement).toBeInTheDocument();
  });

  test('formats confidence percentage correctly', () => {
    const lowConfidenceSignal: Signal = {
      ...mockBuySignal,
      confidence: 0.123
    };
    
    render(<SignalCard signal={lowConfidenceSignal} />);
    
    // Should round to nearest integer
    expect(screen.getByText('12%')).toBeInTheDocument();
  });

  test('handles missing optional fields gracefully', () => {
    const minimalSignal: Signal = {
      symbol: 'MSFT',
      recommendation: 'BUY',
      confidence: 0.8,
      reasoning: 'Strong quarterly results',
      timestamp: '2024-01-15T12:00:00Z'
    };
    
    render(<SignalCard signal={minimalSignal} />);
    
    expect(screen.getByText('MSFT')).toBeInTheDocument();
    expect(screen.getByText('BUY')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('Strong quarterly results')).toBeInTheDocument();
    expect(screen.getByText('INSTANT')).toBeInTheDocument(); // Default type
  });

  test('applies correct styling for different recommendations', () => {
    const { container: buyContainer } = render(<SignalCard signal={mockBuySignal} />);
    const buyRecommendation = buyContainer.querySelector('.signal-recommendation');
    expect(buyRecommendation).toHaveStyle({ color: '#00d4aa' });

    const { container: sellContainer } = render(<SignalCard signal={mockSellSignal} />);
    const sellRecommendation = sellContainer.querySelector('.signal-recommendation');
    expect(sellRecommendation).toHaveStyle({ color: '#f85149' });

    const { container: holdContainer } = render(<SignalCard signal={mockHoldSignal} />);
    const holdRecommendation = holdContainer.querySelector('.signal-recommendation');
    expect(holdRecommendation).toHaveStyle({ color: '#ffa657' });
  });

  test('applies correct confidence color based on value', () => {
    const highConfidenceSignal: Signal = { ...mockBuySignal, confidence: 0.9 };
    const { container: highContainer } = render(<SignalCard signal={highConfidenceSignal} />);
    const highConfidence = highContainer.querySelector('.signal-confidence');
    expect(highConfidence).toHaveStyle({ color: '#00d4aa' });

    const mediumConfidenceSignal: Signal = { ...mockBuySignal, confidence: 0.7 };
    const { container: mediumContainer } = render(<SignalCard signal={mediumConfidenceSignal} />);
    const mediumConfidence = mediumContainer.querySelector('.signal-confidence');
    expect(mediumConfidence).toHaveStyle({ color: '#ffa657' });

    const lowConfidenceSignal: Signal = { ...mockBuySignal, confidence: 0.5 };
    const { container: lowContainer } = render(<SignalCard signal={lowConfidenceSignal} />);
    const lowConfidence = lowContainer.querySelector('.signal-confidence');
    expect(lowConfidence).toHaveStyle({ color: '#f85149' });
  });
});