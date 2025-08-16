import { useState, useEffect, useCallback, useRef } from 'react';
import { Signal } from '../types/Signal';
import { ConnectionStatus } from '../types/ConnectionStatus';

interface WebSocketMessage {
  type: 'signal' | 'status' | 'error';
  data: any;
}

interface UseWebSocketConnectionReturn {
  connectionStatus: ConnectionStatus;
  signals: Signal[];
  isStreamActive: boolean;
  connect: () => void;
  disconnect: () => void;
  subscribeTo: (symbol: string) => void;
  unsubscribeFrom: (symbol: string) => void;
  toggleStream: () => void;
  clearAllSignals: () => void;
}

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:8080';
const RECONNECT_INTERVAL = 3000; // 3 seconds
const MAX_RECONNECT_ATTEMPTS = 10;

export const useWebSocketConnection = (): UseWebSocketConnectionReturn => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [signals, setSignals] = useState<Signal[]>([]);
  const [subscribedSymbols, setSubscribedSymbols] = useState<Set<string>>(new Set());
  const [isStreamActive, setIsStreamActive] = useState<boolean>(true);
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const isManualDisconnectRef = useRef(false);

  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      
      switch (message.type) {
        case 'signal':
          const signal: Signal = message.data;
          setSignals(prev => [...prev, signal]);
          break;
          
        case 'status':
          console.log('WebSocket status:', message.data);
          break;
          
        case 'error':
          console.error('WebSocket error:', message.data);
          break;
          
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }, []);

  const handleOpen = useCallback(() => {
    console.log('WebSocket connected');
    setConnectionStatus('connected');
    reconnectAttemptsRef.current = 0;
    clearReconnectTimeout();
    
    // Resubscribe to all symbols - use current state
    setSubscribedSymbols(currentSymbols => {
      currentSymbols.forEach(symbol => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          try {
            wsRef.current.send(JSON.stringify({
              type: 'subscribe',
              symbol
            }));
          } catch (error) {
            console.warn('Failed to resubscribe to symbol:', symbol, error);
          }
        }
      });
      return currentSymbols; // Return unchanged state
    });
  }, [clearReconnectTimeout]);

  const handleClose = useCallback(() => {
    console.log('WebSocket disconnected');
    setConnectionStatus('disconnected');
    
    if (!isManualDisconnectRef.current && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
      setConnectionStatus('reconnecting');
      reconnectAttemptsRef.current += 1;
      
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, RECONNECT_INTERVAL * Math.pow(1.5, reconnectAttemptsRef.current - 1)); // Exponential backoff
    }
  }, []);

  const handleError = useCallback((error: Event) => {
    console.error('WebSocket error:', error);
    setConnectionStatus('disconnected');
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    if (wsRef.current?.readyState === WebSocket.CONNECTING) {
      return; // Already connecting
    }

    try {
      setConnectionStatus('connecting');
      isManualDisconnectRef.current = false;
      
      wsRef.current = new WebSocket(WS_URL);
      wsRef.current.onopen = handleOpen;
      wsRef.current.onmessage = handleMessage;
      wsRef.current.onclose = handleClose;
      wsRef.current.onerror = handleError;
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setConnectionStatus('disconnected');
    }
  }, [handleOpen, handleMessage, handleClose, handleError]);

  const disconnect = useCallback(() => {
    isManualDisconnectRef.current = true;
    clearReconnectTimeout();
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setConnectionStatus('disconnected');
    reconnectAttemptsRef.current = 0;
  }, [clearReconnectTimeout]);

  const subscribeTo = useCallback((symbol: string) => {
    setSubscribedSymbols(prev => new Set([...prev, symbol]));
    
    // Only send if WebSocket is connected and not null
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({
          type: 'subscribe',
          symbol
        }));
      } catch (error) {
        console.warn('Failed to send subscription message:', error);
      }
    }
    // If not connected, the subscription will happen when connection opens
  }, []);

  const unsubscribeFrom = useCallback((symbol: string) => {
    setSubscribedSymbols(prev => {
      const newSet = new Set(prev);
      newSet.delete(symbol);
      return newSet;
    });
    
    // Filter out signals for this symbol
    setSignals(prev => prev.filter(signal => signal.symbol !== symbol));
    
    // Only send if WebSocket is connected and not null
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({
          type: 'unsubscribe',
          symbol
        }));
      } catch (error) {
        console.warn('Failed to send unsubscription message:', error);
      }
    }
  }, []);

  const toggleStream = useCallback(() => {
    setIsStreamActive(prev => !prev);
  }, []);

  const clearAllSignals = useCallback(() => {
    setSignals([]);
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    connect();
    
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearReconnectTimeout();
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [clearReconnectTimeout]);

  return {
    connectionStatus,
    signals,
    isStreamActive,
    connect,
    disconnect,
    subscribeTo,
    unsubscribeFrom,
    toggleStream,
    clearAllSignals
  };
};