"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamEventSchema = void 0;
exports.validateStreamEvent = validateStreamEvent;
exports.validateStreamEventType = validateStreamEventType;
exports.validateEventPriority = validateEventPriority;
exports.validateEventStatus = validateEventStatus;
exports.createBasicStreamEvent = createBasicStreamEvent;
const joi_1 = __importDefault(require("joi"));
const ulid_1 = require("ulid");
const utils_1 = require("./utils");
const StreamEvent_1 = require("../interfaces/StreamEvent");
/**
 * Joi schema for DataIngestionEventDetails
 */
const dataIngestionEventDetailsSchema = joi_1.default.object({
    source: joi_1.default.string().required(),
    dataType: joi_1.default.string().required(),
    recordCount: joi_1.default.number().integer().min(0).required(),
    processingTimeMs: joi_1.default.number().integer().min(0).required(),
    errors: joi_1.default.array().items(joi_1.default.string()).optional()
});
/**
 * Joi schema for AnalysisEventDetails
 */
const analysisEventDetailsSchema = joi_1.default.object({
    analysisType: joi_1.default.string().valid('technical', 'sentiment', 'fundamental').required(),
    inputDataPoints: joi_1.default.number().integer().min(0).required(),
    confidence: joi_1.default.number().min(0).max(1).required(),
    processingTimeMs: joi_1.default.number().integer().min(0).required(),
    keyFindings: joi_1.default.array().items(joi_1.default.string()).required()
});
/**
 * Joi schema for RecommendationChangeEventDetails
 */
const recommendationChangeEventDetailsSchema = joi_1.default.object({
    previousRecommendation: joi_1.default.string().valid('BUY', 'SELL', 'HOLD').required(),
    newRecommendation: joi_1.default.string().valid('BUY', 'SELL', 'HOLD').required(),
    confidenceChange: joi_1.default.number().min(-1).max(1).required(),
    triggeringFactors: joi_1.default.array().items(joi_1.default.string()).min(1).required(),
    impactScore: joi_1.default.number().min(0).max(1).required()
});
/**
 * Joi schema for ConflictDetectionEventDetails
 */
const conflictDetectionEventDetailsSchema = joi_1.default.object({
    conflictType: joi_1.default.string().valid('data_mismatch', 'source_disagreement', 'anomaly_detected').required(),
    affectedSources: joi_1.default.array().items(joi_1.default.string()).min(1).required(),
    conflictSeverity: joi_1.default.string().valid('low', 'medium', 'high').required(),
    resolutionAction: joi_1.default.string().required(),
    conflictDetails: joi_1.default.object().required()
});
/**
 * Joi schema for StreamEvent validation
 */
exports.streamEventSchema = joi_1.default.object({
    id: utils_1.ulidSchema
        .required()
        .description('Unique event identifier (ULID)'),
    timestamp: joi_1.default.date()
        .required()
        .description('When event occurred'),
    type: joi_1.default.string()
        .valid('data_ingestion', 'analysis', 'recommendation_change', 'conflict_detected', 'system_alert', 'performance_metric')
        .required()
        .description('Type of event'),
    symbol: joi_1.default.string()
        .pattern(/^[A-Z]{1,5}$/)
        .optional()
        .description('Related stock symbol'),
    description: joi_1.default.string()
        .min(1)
        .max(500)
        .required()
        .description('Human-readable description'),
    details: joi_1.default.alternatives()
        .try(dataIngestionEventDetailsSchema, analysisEventDetailsSchema, recommendationChangeEventDetailsSchema, conflictDetectionEventDetailsSchema, joi_1.default.object() // Generic object for other event types
    )
        .required()
        .description('Event-specific details'),
    priority: joi_1.default.number()
        .valid(...Object.values(StreamEvent_1.EventPriority).filter(v => typeof v === 'number'))
        .required()
        .description('Event priority level'),
    status: joi_1.default.string()
        .valid(...Object.values(StreamEvent_1.EventStatus))
        .required()
        .description('Processing status'),
    tags: joi_1.default.array()
        .items(joi_1.default.string().max(50))
        .max(20)
        .required()
        .description('Tags for filtering'),
    relatedEvents: utils_1.ulidArraySchema
        .optional()
        .description('Related event IDs (ULIDs)'),
    durationMs: joi_1.default.number()
        .integer()
        .min(0)
        .optional()
        .description('Event duration'),
    actionItems: joi_1.default.array()
        .items(joi_1.default.string().max(200))
        .max(10)
        .optional()
        .description('User-facing action items')
});
/**
 * Validate a StreamEvent object
 */
function validateStreamEvent(event) {
    const result = exports.streamEventSchema.validate(event, { abortEarly: false });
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
 * Validate stream event type
 */
function validateStreamEventType(type) {
    return ['data_ingestion', 'analysis', 'recommendation_change', 'conflict_detected', 'system_alert', 'performance_metric'].includes(type);
}
/**
 * Validate event priority
 */
function validateEventPriority(priority) {
    return Object.values(StreamEvent_1.EventPriority).includes(priority);
}
/**
 * Validate event status
 */
function validateEventStatus(status) {
    return Object.values(StreamEvent_1.EventStatus).includes(status);
}
/**
 * Create a basic stream event with required fields
 */
function createBasicStreamEvent(type, description, details, priority = StreamEvent_1.EventPriority.MEDIUM) {
    return {
        id: (0, ulid_1.ulid)(),
        timestamp: new Date(),
        type,
        description,
        details,
        priority,
        status: StreamEvent_1.EventStatus.PENDING,
        tags: []
    };
}
//# sourceMappingURL=streamEventValidation.js.map