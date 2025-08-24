import { useState, useEffect } from 'react';

interface PriceData {
  price: number;
  change: number;
  changePercent: number;
  lastUpdated: string;
}

export const useCurrentPrice = (symbol: string) => {
  const [priceData, setPriceData] = useState<PriceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Generate mock current price data (in production, this would fetch from a real API)
    const generateCurrentPrice = (symbol: string): PriceData => {
      const basePrices: Record<string, number> = {
        'AAPL': 185.50,
        'TSLA': 245.30,
        'NVDA': 875.20,
        'MSFT': 415.75,
        'GOOGL': 142.80,
        'AMZN': 155.90,
        'META': 485.60,
        'BBAI': 12.45,
        'UNH': 520.30,
        'AMD': 165.40,
        'NFLX': 485.20,
        'SPY': 485.75
      };

      const basePrice = basePrices[symbol] || 100.00;
      const priceVariation = (Math.random() - 0.5) * 0.08; // ±4% variation
      const currentPrice = basePrice * (1 + priceVariation);
      const change = currentPrice - basePrice;
      const changePercent = (change / basePrice) * 100;

      return {
        price: Math.round(currentPrice * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        lastUpdated: new Date().toISOString()
      };
    };

    const updatePrice = () => {
      setPriceData(generateCurrentPrice(symbol));
      setIsLoading(false);
    };

    // Initial price fetch
    updatePrice();

    // Update price every 5 seconds (simulating real-time updates)
    const interval = setInterval(updatePrice, 5000);

    return () => clearInterval(interval);
  }, [symbol]);

  return { priceData, isLoading };
};