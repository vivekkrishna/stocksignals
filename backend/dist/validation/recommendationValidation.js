"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationSchema = void 0;
exports.validateRecommendation = validateRecommendation;
exports.validateRecommendationType = validateRecommendationType;
exports.validateConfidenceScore = validateConfidenceScore;
exports.validateRecommendationTiming = validateRecommendationTiming;
const joi_1 = __importDefault(require("joi"));
const utils_1 = require("./utils");
/**
 * Joi schema for ReasoningDetail validation
 */
const reasoningDetailSchema = joi_1.default.object({
    category: joi_1.default.string()
        .valid('technical', 'sentiment', 'fundamental', 'news', 'historical')
        .required()
        .description('Category of reasoning'),
    description: joi_1.default.string()
        .min(1)
        .max(500)
        .required()
        .description('Human-readable description'),
    weight: joi_1.default.number()
        .min(0)
        .max(1)
        .required()
        .description('Impact weight (0-1)'),
    supportingData: joi_1.default.object()
        .optional()
        .description('Supporting data or metrics')
});
/**
 * Joi schema for TechnicalFactors validation
 */
const technicalFactorsSchema = joi_1.default.object({
    rsi: joi_1.default.object({
        value: joi_1.default.number().min(0).max(100).required(),
        signal: joi_1.default.string().valid('oversold', 'overbought', 'neutral').required()
    }).required(),
    macd: joi_1.default.object({
        value: joi_1.default.number().required(),
        signal: joi_1.default.number().required(),
        histogram: joi_1.default.number().required(),
        trend: joi_1.default.string().valid('bullish', 'bearish', 'neutral').required()
    }).required(),
    movingAverages: joi_1.default.object({
        sma20: joi_1.default.number().positive().required(),
        sma50: joi_1.default.number().positive().required(),
        position: joi_1.default.string().valid('above', 'below', 'crossing').required()
    }).required(),
    bollingerBands: joi_1.default.object({
        upper: joi_1.default.number().positive().required(),
        middle: joi_1.default.number().positive().required(),
        lower: joi_1.default.number().positive().required(),
        position: joi_1.default.string().valid('above_upper', 'below_lower', 'within_bands').required()
    }).required()
});
/**
 * Joi schema for SentimentFactors validation
 */
const sentimentFactorsSchema = joi_1.default.object({
    overallSentiment: joi_1.default.number()
        .min(-1)
        .max(1)
        .required()
        .description('Overall sentiment score (-1 to 1)'),
    newsSentiment: joi_1.default.object({
        score: joi_1.default.number().min(-1).max(1).required(),
        articleCount: joi_1.default.number().integer().min(0).required(),
        sources: joi_1.default.array().items(joi_1.default.string()).min(0).required()
    }).required(),
    socialSentiment: joi_1.default.object({
        score: joi_1.default.number().min(-1).max(1).required(),
        volume: joi_1.default.number().integer().min(0).required(),
        platforms: joi_1.default.array().items(joi_1.default.string()).min(0).required()
    }).optional(),
    analystSentiment: joi_1.default.object({
        score: joi_1.default.number().min(-1).max(1).required(),
        upgradeDowngradeCount: joi_1.default.number().integer().required()
    }).optional()
});
/**
 * Joi schema for FundamentalFactors validation
 */
const fundamentalFactorsSchema = joi_1.default.object({
    peRatio: joi_1.default.object({
        current: joi_1.default.number().positive().required(),
        sectorAverage: joi_1.default.number().positive().required(),
        comparison: joi_1.default.string().valid('undervalued', 'overvalued', 'fair').required()
    }).required(),
    earnings: joi_1.default.object({
        lastQuarter: joi_1.default.object({
            actual: joi_1.default.number().required(),
            expected: joi_1.default.number().required(),
            surprise: joi_1.default.number().required()
        }).required(),
        growth: joi_1.default.number().required()
    }).required(),
    revenue: joi_1.default.object({
        current: joi_1.default.number().positive().required(),
        growth: joi_1.default.number().required(),
        guidance: joi_1.default.number().positive().optional()
    }).required()
});
/**
 * Joi schema for Recommendation validation
 */
exports.recommendationSchema = joi_1.default.object({
    id: utils_1.ulidSchema
        .required()
        .description('Unique recommendation identifier (ULID)'),
    symbol: joi_1.default.string()
        .pattern(/^[A-Z]{1,5}$/)
        .required()
        .description('Stock ticker symbol'),
    recommendation: joi_1.default.string()
        .valid('BUY', 'SELL', 'HOLD')
        .required()
        .description('Trading recommendation'),
    confidence: joi_1.default.number()
        .min(0)
        .max(1)
        .required()
        .description('Confidence score (0-1)'),
    reasoning: joi_1.default.array()
        .items(reasoningDetailSchema)
        .min(1)
        .required()
        .description('Detailed reasoning breakdown'),
    timestamp: joi_1.default.date()
        .required()
        .description('When recommendation was generated'),
    expiresAt: joi_1.default.date()
        .greater(joi_1.default.ref('timestamp'))
        .required()
        .description('When recommendation expires'),
    factors: joi_1.default.object({
        technical: technicalFactorsSchema.required(),
        sentiment: sentimentFactorsSchema.required(),
        fundamental: fundamentalFactorsSchema.required()
    }).required(),
    targetPrice: joi_1.default.number()
        .positive()
        .optional()
        .description('Target price'),
    stopLoss: joi_1.default.number()
        .positive()
        .optional()
        .description('Stop loss price'),
    timeHorizon: joi_1.default.string()
        .valid('short', 'medium', 'long')
        .optional()
        .description('Expected time horizon')
});
/**
 * Validate a Recommendation object
 */
function validateRecommendation(recommendation) {
    const result = exports.recommendationSchema.validate(recommendation, { abortEarly: false });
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
function validateRecommendationType(type) {
    return ['BUY', 'SELL', 'HOLD'].includes(type);
}
/**
 * Validate confidence score
 */
function validateConfidenceScore(confidence) {
    return confidence >= 0 && confidence <= 1;
}
/**
 * Validate that expiration is after timestamp
 */
function validateRecommendationTiming(timestamp, expiresAt) {
    return expiresAt.getTime() > timestamp.getTime();
}
//# sourceMappingURL=recommendationValidation.js.map