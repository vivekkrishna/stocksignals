import { DataPoint, HealthStatus } from '../interfaces/DataSource';
/**
 * Joi schema for DataPoint validation
 */
export declare const dataPointSchema: any;
/**
 * Validate a DataPoint object
 */
export declare function validateDataPoint(dataPoint: unknown): {
    isValid: boolean;
    error?: string;
    value?: DataPoint;
};
/**
 * Validate health status
 */
export declare function validateHealthStatus(status: string): status is HealthStatus;
/**
 * Validate data type
 */
export declare function validateDataType(type: string): boolean;
/**
 * Validate confidence score
 */
export declare function validateConfidence(confidence: number): boolean;
/**
 * Create a basic data point with required fields
 */
export declare function createBasicDataPoint(symbol: string, type: string, data: unknown, source: string, confidence?: number): Partial<DataPoint>;
//# sourceMappingURL=dataSourceValidation.d.ts.map