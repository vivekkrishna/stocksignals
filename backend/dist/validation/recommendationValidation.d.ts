import { Recommendation, RecommendationType } from '../interfaces/Recommendation';
/**
 * Joi schema for Recommendation validation
 */
export declare const recommendationSchema: any;
/**
 * Validate a Recommendation object
 */
export declare function validateRecommendation(recommendation: unknown): {
    isValid: boolean;
    error?: string;
    value?: Recommendation;
};
/**
 * Validate recommendation type
 */
export declare function validateRecommendationType(type: string): type is RecommendationType;
/**
 * Validate confidence score
 */
export declare function validateConfidenceScore(confidence: number): boolean;
/**
 * Validate that expiration is after timestamp
 */
export declare function validateRecommendationTiming(timestamp: Date, expiresAt: Date): boolean;
//# sourceMappingURL=recommendationValidation.d.ts.map