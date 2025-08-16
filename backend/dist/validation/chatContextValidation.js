"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatSessionMetadataSchema = exports.chatContextSchema = void 0;
exports.validateChatContext = validateChatContext;
exports.validateChatMessage = validateChatMessage;
exports.validateChatSessionMetadata = validateChatSessionMetadata;
exports.validateChatMessageType = validateChatMessageType;
exports.createBasicChatMessage = createBasicChatMessage;
const joi_1 = __importDefault(require("joi"));
const ulid_1 = require("ulid");
const utils_1 = require("./utils");
/**
 * Joi schema for ChatMessage validation
 */
const chatMessageSchema = joi_1.default.object({
    id: utils_1.ulidSchema
        .required()
        .description('Unique message identifier (ULID)'),
    type: joi_1.default.string()
        .valid('user', 'assistant', 'system')
        .required()
        .description('Message type'),
    content: joi_1.default.string()
        .min(1)
        .max(10000)
        .required()
        .description('Message content'),
    timestamp: joi_1.default.date()
        .required()
        .description('When message was sent'),
    metadata: joi_1.default.object()
        .optional()
        .description('Optional metadata'),
    references: joi_1.default.object({
        eventIds: utils_1.ulidArraySchema.optional(),
        recommendationIds: utils_1.ulidArraySchema.optional(),
        dataPoints: joi_1.default.array().items(joi_1.default.string()).optional()
    }).optional()
});
/**
 * Joi schema for ChatContext validation
 */
exports.chatContextSchema = joi_1.default.object({
    sessionId: utils_1.ulidSchema
        .required()
        .description('Unique session identifier (ULID)'),
    symbol: joi_1.default.string()
        .pattern(/^[A-Z]{1,5}$/)
        .required()
        .description('Stock symbol for this chat'),
    relatedEvents: utils_1.ulidArraySchema
        .required()
        .description('Related stream event IDs (ULIDs)'),
    currentRecommendation: joi_1.default.object()
        .optional()
        .description('Current active recommendation'),
    conversationHistory: joi_1.default.array()
        .items(chatMessageSchema)
        .required()
        .description('Complete conversation history'),
    createdAt: joi_1.default.date()
        .required()
        .description('Session creation time'),
    lastActivity: joi_1.default.date()
        .min(joi_1.default.ref('createdAt'))
        .required()
        .description('Last activity timestamp'),
    isActive: joi_1.default.boolean()
        .required()
        .description('Whether session is active'),
    preferences: joi_1.default.object({
        detailLevel: joi_1.default.string().valid('brief', 'standard', 'detailed').required(),
        focusAreas: joi_1.default.array()
            .items(joi_1.default.string().valid('technical', 'fundamental', 'sentiment', 'news'))
            .min(1)
            .required(),
        includeHistoricalContext: joi_1.default.boolean().required()
    }).optional(),
    contextSummary: joi_1.default.object({
        keyTopics: joi_1.default.array().items(joi_1.default.string().max(100)).required(),
        keyInsights: joi_1.default.array().items(joi_1.default.string().max(200)).required(),
        openQuestions: joi_1.default.array().items(joi_1.default.string().max(200)).required()
    }).optional()
});
/**
 * Joi schema for ChatSessionMetadata validation
 */
exports.chatSessionMetadataSchema = joi_1.default.object({
    sessionId: utils_1.ulidSchema
        .required()
        .description('Session identifier (ULID)'),
    messageCount: joi_1.default.number()
        .integer()
        .min(0)
        .required()
        .description('Total message count'),
    durationMs: joi_1.default.number()
        .integer()
        .min(0)
        .required()
        .description('Session duration'),
    satisfactionRating: joi_1.default.number()
        .integer()
        .min(1)
        .max(5)
        .optional()
        .description('User satisfaction rating'),
    outcome: joi_1.default.string()
        .valid('resolved', 'ongoing', 'abandoned', 'escalated')
        .optional()
        .description('Session outcome'),
    metrics: joi_1.default.object({
        avgResponseTimeMs: joi_1.default.number().integer().min(0).required(),
        userEngagementScore: joi_1.default.number().min(0).max(1).required(),
        accuracyScore: joi_1.default.number().min(0).max(1).optional()
    }).optional()
});
/**
 * Validate a ChatContext object
 */
function validateChatContext(context) {
    const result = exports.chatContextSchema.validate(context, { abortEarly: false });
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
 * Validate a ChatMessage object
 */
function validateChatMessage(message) {
    const result = chatMessageSchema.validate(message, { abortEarly: false });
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
 * Validate a ChatSessionMetadata object
 */
function validateChatSessionMetadata(metadata) {
    const result = exports.chatSessionMetadataSchema.validate(metadata, { abortEarly: false });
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
 * Validate chat message type
 */
function validateChatMessageType(type) {
    return ['user', 'assistant', 'system'].includes(type);
}
/**
 * Create a basic chat message
 */
function createBasicChatMessage(type, content, id) {
    return {
        id: id || (0, ulid_1.ulid)(),
        type,
        content,
        timestamp: new Date()
    };
}
//# sourceMappingURL=chatContextValidation.js.map