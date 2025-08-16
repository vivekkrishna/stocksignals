/**
 * Trading recommendation types
 */
export type RecommendationType = 'BUY' | 'SELL' | 'HOLD';
/**
 * Detailed reasoning for a recommendation component
 */
export interface ReasoningDetail {
    /** Category of the reasoning (e.g., 'technical', 'sentiment', 'fundamental') */
    category: string;
    /** Human-readable description of the reasoning */
    description: string;
    /** Impact weight of this factor on the final recommendation (0-1) */
    weight: number;
    /** Supporting data or metrics */
    supportingData?: Record<string, unknown>;
}
/**
 * Technical analysis factors contributing to recommendation
 */
export interface TechnicalFactors {
    /** RSI value and signal */
    rsi: {
        value: number;
        signal: 'oversold' | 'overbought' | 'neutral';
    };
    /** MACD indicators */
    macd: {
        value: number;
        signal: number;
        histogram: number;
        trend: 'bullish' | 'bearish' | 'neutral';
    };
    /** Moving averages */
    movingAverages: {
        sma20: number;
        sma50: number;
        position: 'above' | 'below' | 'crossing';
    };
    /** Bollinger Bands */
    bollingerBands: {
        upper: number;
        middle: number;
        lower: number;
        position: 'above_upper' | 'below_lower' | 'within_bands';
    };
}
/**
 * Sentiment analysis factors
 */
export interface SentimentFactors {
    /** Overall sentiment score (-1 to 1) */
    overallSentiment: number;
    /** News sentiment breakdown */
    newsSentiment: {
        score: number;
        articleCount: number;
        sources: string[];
    };
    /** Social media sentiment (if available) */
    socialSentiment?: {
        score: number;
        volume: number;
        platforms: string[];
    };
    /** Analyst sentiment */
    analystSentiment?: {
        score: number;
        upgradeDowngradeCount: number;
    };
}
/**
 * Fundamental analysis factors
 */
export interface FundamentalFactors {
    /** P/E ratio and comparison to sector */
    peRatio: {
        current: number;
        sectorAverage: number;
        comparison: 'undervalued' | 'overvalued' | 'fair';
    };
    /** Earnings data */
    earnings: {
        lastQuarter: {
            actual: number;
            expected: number;
            surprise: number;
        };
        growth: number;
    };
    /** Revenue metrics */
    revenue: {
        current: number;
        growth: number;
        guidance?: number;
    };
}
/**
 * Core recommendation interface
 */
export interface Recommendation {
    /** Unique identifier for this recommendation */
    id: string;
    /** Stock symbol this recommendation applies to */
    symbol: string;
    /** The actual recommendation */
    recommendation: RecommendationType;
    /** Confidence score (0-1) */
    confidence: number;
    /** Detailed reasoning breakdown */
    reasoning: ReasoningDetail[];
    /** When this recommendation was generated */
    timestamp: Date;
    /** When this recommendation expires/becomes stale */
    expiresAt: Date;
    /** Detailed factor analysis */
    factors: {
        technical: TechnicalFactors;
        sentiment: SentimentFactors;
        fundamental: FundamentalFactors;
    };
    /** Target price (if applicable) */
    targetPrice?: number;
    /** Stop loss price (if applicable) */
    stopLoss?: number;
    /** Expected time horizon for this recommendation */
    timeHorizon?: 'short' | 'medium' | 'long';
}
//# sourceMappingURL=Recommendation.d.ts.map