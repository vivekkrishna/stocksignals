import { useState, useCallback } from 'react';
import { Signal } from '../types/Signal';

interface UseSignalHistoryReturn {
  signalHistory: Signal[];
  addSignal: (signal: Signal) => void;
  clearHistory: () => void;
  getSignalsBySymbol: (symbol: string) => Signal[];
}

const MAX_HISTORY_SIZE = 1000; // Keep last 1000 signals

export const useSignalHistory = (): UseSignalHistoryReturn => {
  const [signalHistory, setSignalHistory] = useState<Signal[]>([]);

  const addSignal = useCallback((signal: Signal) => {
    setSignalHistory(prev => {
      // Check if signal already exists (prevent duplicates)
      const exists = prev.some(s => 
        s.symbol === signal.symbol && 
        s.timestamp === signal.timestamp &&
        s.recommendation === signal.recommendation
      );
      
      if (exists) {
        return prev;
      }

      const newHistory = [...prev, signal];
      
      // Keep only the most recent signals
      if (newHistory.length > MAX_HISTORY_SIZE) {
        return newHistory.slice(-MAX_HISTORY_SIZE);
      }
      
      return newHistory;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setSignalHistory([]);
  }, []);

  const getSignalsBySymbol = useCallback((symbol: string) => {
    return signalHistory.filter(signal => signal.symbol === symbol);
  }, [signalHistory]);

  return {
    signalHistory,
    addSignal,
    clearHistory,
    getSignalsBySymbol
  };
};