"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dataPointSchema = void 0;
exports.validateDataPoint = validateDataPoint;
exports.validateHealthStatus = validateHealthStatus;
exports.validateDataType = validateDataType;
exports.validateConfidence = validateConfidence;
exports.createBasicDataPoint = createBasicDataPoint;
const joi_1 = __importDefault(require("joi"));
const DataSource_1 = require("../interfaces/DataSource");
/**
 * Joi schema for DataPoint validation
 */
exports.dataPointSchema = joi_1.default.object({
    symbol: joi_1.default.string()
        .pattern(/^[A-Z]{1,5}$/)
        .required()
        .description('Stock ticker symbol'),
    timestamp: joi_1.default.date()
        .required()
        .description('Data generation timestamp'),
    type: joi_1.default.string()
        .valid('price', 'news', 'earnings', 'guidance', 'volume', 'technical')
        .required()
        .description('Type of data'),
    data: joi_1.default.any()
        .required()
        .description('Actual data payload'),
    source: joi_1.default.string()
        .min(1)
        .max(100)
        .required()
        .description('Source identifier'),
    confidence: joi_1.default.number()
        .min(0)
        .max(1)
        .required()
        .description('Data reliability confidence'),
    metadata: joi_1.default.object()
        .optional()
        .description('Optional metadata')
});
/**
 * Validate a DataPoint object
 */
function validateDataPoint(dataPoint) {
    const result = exports.dataPointSchema.validate(dataPoint, { abortEarly: false });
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
function validateHealthStatus(status) {
    return Object.values(DataSource_1.HealthStatus).includes(status);
}
/**
 * Validate data type
 */
function validateDataType(type) {
    return ['price', 'news', 'earnings', 'guidance', 'volume', 'technical'].includes(type);
}
/**
 * Validate confidence score
 */
function validateConfidence(confidence) {
    return confidence >= 0 && confidence <= 1;
}
/**
 * Create a basic data point with required fields
 */
function createBasicDataPoint(symbol, type, data, source, confidence = 1.0) {
    return {
        symbol: symbol.toUpperCase(),
        timestamp: new Date(),
        type: type,
        data,
        source,
        confidence
    };
}
//# sourceMappingURL=dataSourceValidation.js.map