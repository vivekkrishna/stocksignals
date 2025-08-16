import Joi from 'joi';
import { ulidSchema } from './utils';
import { 
  Recommendation, 
  RecommendationType, 
  ReasoningDetail, 
  TechnicalFactors, 
  SentimentFactors, 
  FundamentalFactors 
} from '../interfaces/Recommendation';

/**
 * Joi schema for ReasoningDetail validation
 */
const reasoningDetailSchema = Joi.object<ReasoningDetail>({
  category: Joi.string()
    .valid('technical', 'sentiment', 'fundamental', 'news', 'historical')
    .required()
    .description('Category of reasoning'),
    
  description: Joi.string()
    .min(1)
    .max(500)
    .required()
    .description('Human-readable description'),
    
  weight: Joi.number()
    .min(0)
    .max(1)
    .required()
    .description('Impact weight (0-1)'),
    
  supportingData: Joi.object()
    .optional()
    .description('Supporting data or metrics')
});

/**
 * Joi schema for TechnicalFactors validation
 */
const technicalFactorsSchema = Joi.object<TechnicalFactors>({
  rsi: Joi.object({
    value: Joi.number().min(0).max(100).required(),
    signal: Joi.string().valid('oversold', 'overbought', 'neutral').required()
  }).required(),
  
  macd: Joi.object({
    value: Joi.number().required(),
    signal: Joi.number().required(),
    histogram: Joi.number().required(),
    trend: Joi.string().valid('bullish', 'bearish', 'neutral').required()
  }).required(),
  
  movingAverages: Joi.object({
    sma20: Joi.number().positive().required(),
    sma50: Joi.number().positive().required(),
    position: Joi.string().valid('above', 'below', 'crossing').required()
  }).required(),
  
  bollingerBands: Joi.object({
    upper: Joi.number().positive().required(),
    middle: Joi.number().positive().required(),
    lower: Joi.number().positive().required(),
    position: Joi.string().valid('above_upper', 'below_lower', 'within_bands').required()
  }).required()
});

/**
 * Joi schema for SentimentFactors validation
 */
const sentimentFactorsSchema = Joi.object<SentimentFactors>({
  overallSentiment: Joi.number()
    .min(-1)
    .max(1)
    .required()
    .description('Overall sentiment score (-1 to 1)'),
    
  newsSentiment: Joi.object({
    score: Joi.number().min(-1).max(1).required(),
    articleCount: Joi.number().integer().min(0).required(),
    sources: Joi.array().items(Joi.string()).min(0).required()
  }).required(),
  
  socialSentiment: Joi.object({
    score: Joi.number().min(-1).max(1).required(),
    volume: Joi.number().integer().min(0).required(),
    platforms: Joi.array().items(Joi.string()).min(0).required()
  }).optional(),
  
  analystSentiment: Joi.object({
    score: Joi.number().min(-1).max(1).required(),
    upgradeDowngradeCount: Joi.number().integer().required()
  }).optional()
});

/**
 * Joi schema for FundamentalFactors validation
 */
const fundamentalFactorsSchema = Joi.object<FundamentalFactors>({
  peRatio: Joi.object({
    current: Joi.number().positive().required(),
    sectorAverage: Joi.number().positive().required(),
    comparison: Joi.string().valid('undervalued', 'overvalued', 'fair').required()
  }).required(),
  
  earnings: Joi.object({
    lastQuarter: Joi.object({
      actual: Joi.number().required(),
      expected: Joi.number().required(),
      surprise: Joi.number().required()
    }).required(),
    growth: Joi.number().required()
  }).required(),
  
  revenue: Joi.object({
    current: Joi.number().positive().required(),
    growth: Joi.number().required(),
    guidance: Joi.number().positive().optional()
  }).required()
});

/**
 * Joi schema for Recommendation validation
 */
export const recommendationSchema = Joi.object<Recommendation>({
  id: ulidSchema
    .required()
    .description('Unique recommendation identifier (ULID)'),
    
  symbol: Joi.string()
    .pattern(/^[A-Z]{1,5}$/)
    .required()
    .description('Stock ticker symbol'),
    
  recommendation: Joi.string()
    .valid('BUY', 'SELL', 'HOLD')
    .required()
    .description('Trading recommendation'),
    
  confidence: Joi.number()
    .min(0)
    .max(1)
    .required()
    .description('Confidence score (0-1)'),
    
  reasoning: Joi.array()
    .items(reasoningDetailSchema)
    .min(1)
    .required()
    .description('Detailed reasoning breakdown'),
    
  timestamp: Joi.date()
    .required()
    .description('When recommendation was generated'),
    
  expiresAt: Joi.date()
    .greater(Joi.ref('timestamp'))
    .required()
    .description('When recommendation expires'),
    
  factors: Joi.object({
    technical: technicalFactorsSchema.required(),
    sentiment: sentimentFactorsSchema.required(),
    fundamental: fundamentalFactorsSchema.required()
  }).required(),
  
  targetPrice: Joi.number()
    .positive()
    .optional()
    .description('Target price'),
    
  stopLoss: Joi.number()
    .positive()
    .optional()
    .description('Stop loss price'),
    
  timeHorizon: Joi.string()
    .valid('short', 'medium', 'long')
    .optional()
    .description('Expected time horizon')
});

/**
 * Validate a Recommendation object
 */
export function validateRecommendation(recommendation: unknown): { isValid: boolean; error?: string; value?: Recommendation } {
  const result = recommendationSchema.validate(recommendation, { abortEarly: false });
  
  if (result.error) {
    return {
      isValid: false,
      error: result.error.details.map(d => d.message).join('; ')
    };
  }
  
  return {
    isValid: true,
    value: result.value
  };
}

/**
 * Validate recommendation type
 */
export function validateRecommendationType(type: string): type is RecommendationType {
  return ['BUY', 'SELL', 'HOLD'].includes(type);
}

/**
 * Validate confidence score
 */
export function validateConfidenceScore(confidence: number): boolean {
  return confidence >= 0 && confidence <= 1;
}

/**
 * Validate that expiration is after timestamp
 */
export function validateRecommendationTiming(timestamp: Date, expiresAt: Date): boolean {
  return expiresAt.getTime() > timestamp.getTime();
}