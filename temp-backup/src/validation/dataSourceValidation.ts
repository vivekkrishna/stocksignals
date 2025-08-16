import Joi from 'joi';
import { DataPoint, HealthStatus } from '../interfaces/DataSource';

/**
 * Joi schema for DataPoint validation
 */
export const dataPointSchema = Joi.object<DataPoint>({
  symbol: Joi.string()
    .pattern(/^[A-Z]{1,5}$/)
    .required()
    .description('Stock ticker symbol'),
    
  timestamp: Joi.date()
    .required()
    .description('Data generation timestamp'),
    
  type: Joi.string()
    .valid('price', 'news', 'earnings', 'guidance', 'volume', 'technical')
    .required()
    .description('Type of data'),
    
  data: Joi.any()
    .required()
    .description('Actual data payload'),
    
  source: Joi.string()
    .min(1)
    .max(100)
    .required()
    .description('Source identifier'),
    
  confidence: Joi.number()
    .min(0)
    .max(1)
    .required()
    .description('Data reliability confidence'),
    
  metadata: Joi.object()
    .optional()
    .description('Optional metadata')
});

/**
 * Validate a DataPoint object
 */
export function validateDataPoint(dataPoint: unknown): { isValid: boolean; error?: string; value?: DataPoint } {
  const result = dataPointSchema.validate(dataPoint, { abortEarly: false });
  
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
 * Validate health status
 */
export function validateHealthStatus(status: string): status is HealthStatus {
  return Object.values(HealthStatus).includes(status as HealthStatus);
}

/**
 * Validate data type
 */
export function validateDataType(type: string): boolean {
  return ['price', 'news', 'earnings', 'guidance', 'volume', 'technical'].includes(type);
}

/**
 * Validate confidence score
 */
export function validateConfidence(confidence: number): boolean {
  return confidence >= 0 && confidence <= 1;
}

/**
 * Create a basic data point with required fields
 */
export function createBasicDataPoint(
  symbol: string,
  type: string,
  data: unknown,
  source: string,
  confidence: number = 1.0
): Partial<DataPoint> {
  return {
    symbol: symbol.toUpperCase(),
    timestamp: new Date(),
    type: type as DataPoint['type'],
    data,
    source,
    confidence
  };
}