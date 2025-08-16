import { useState, useEffect, useCallback } from 'react';

export interface UpcomingEvent {
  type: 'EARNINGS' | 'GUIDANCE' | 'DIVIDEND' | 'SPLIT' | 'FDA_APPROVAL' | 'CONFERENCE';
  date: string; // ISO string
  description: string;
  importance: 'HIGH' | 'MEDIUM' | 'LOW';
}

interface UseUpcomingEventsReturn {
  events: UpcomingEvent[];
  nextEvent: UpcomingEvent | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

export const useUpcomingEvents = (symbol: string): UseUpcomingEventsReturn => {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!symbol) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/stocks/${symbol}/events`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch events: ${response.status}`);
      }

      const data = await response.json();
      setEvents(data.events || []);
    } catch (err) {
      console.error('Failed to fetch upcoming events:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      
      // Fallback to mock data for development
      setEvents(getMockEvents(symbol));
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  // Get the next upcoming event (closest to current date)
  const nextEvent = events.length > 0 
    ? events
        .filter(event => new Date(event.date) > new Date())
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] || null
    : null;

  // Fetch events on mount and when symbol changes
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return {
    events,
    nextEvent,
    loading,
    error,
    refetch: fetchEvents
  };
};

// Mock data for development/fallback
function getMockEvents(symbol: string): UpcomingEvent[] {
  const mockEvents: Record<string, UpcomingEvent[]> = {
    'BBAI': [{
      type: 'EARNINGS',
      date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      description: 'Q4 2024 Earnings Call',
      importance: 'HIGH'
    }],
    'UNH': [{
      type: 'GUIDANCE',
      date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      description: '2025 Financial Guidance Update',
      importance: 'MEDIUM'
    }],
    'AAPL': [{
      type: 'CONFERENCE',
      date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
      description: 'Apple Developer Conference',
      importance: 'LOW'
    }],
    'TSLA': [{
      type: 'DIVIDEND',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      description: 'Ex-Dividend Date',
      importance: 'MEDIUM'
    }],
    'NVDA': [{
      type: 'SPLIT',
      date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      description: '4:1 Stock Split',
      importance: 'HIGH'
    }]
  };

  return mockEvents[symbol] || [{
    type: 'EARNINGS',
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Quarterly Earnings Call',
    importance: 'MEDIUM'
  }];
}