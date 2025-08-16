import Joi from 'joi';
import { ulid } from 'ulid';
import { ulidSchema, ulidArraySchema } from './utils';
import { 
  ChatContext, 
  ChatMessage, 
  ChatMessageType, 
  ChatSessionMetadata 
} from '../interfaces/ChatContext';

/**
 * Joi schema for ChatMessage validation
 */
const chatMessageSchema = Joi.object<ChatMessage>({
  id: ulidSchema
    .required()
    .description('Unique message identifier (ULID)'),
    
  type: Joi.string()
    .valid('user', 'assistant', 'system')
    .required()
    .description('Message type'),
    
  content: Joi.string()
    .min(1)
    .max(10000)
    .required()
    .description('Message content'),
    
  timestamp: Joi.date()
    .required()
    .description('When message was sent'),
    
  metadata: Joi.object()
    .optional()
    .description('Optional metadata'),
    
  references: Joi.object({
    eventIds: ulidArraySchema.optional(),
    recommendationIds: ulidArraySchema.optional(),
    dataPoints: Joi.array().items(Joi.string()).optional()
  }).optional()
});

/**
 * Joi schema for ChatContext validation
 */
export const chatContextSchema = Joi.object<ChatContext>({
  sessionId: ulidSchema
    .required()
    .description('Unique session identifier (ULID)'),
    
  symbol: Joi.string()
    .pattern(/^[A-Z]{1,5}$/)
    .required()
    .description('Stock symbol for this chat'),
    
  relatedEvents: ulidArraySchema
    .required()
    .description('Related stream event IDs (ULIDs)'),
    
  currentRecommendation: Joi.object()
    .optional()
    .description('Current active recommendation'),
    
  conversationHistory: Joi.array()
    .items(chatMessageSchema)
    .required()
    .description('Complete conversation history'),
    
  createdAt: Joi.date()
    .required()
    .description('Session creation time'),
    
  lastActivity: Joi.date()
    .min(Joi.ref('createdAt'))
    .required()
    .description('Last activity timestamp'),
    
  isActive: Joi.boolean()
    .required()
    .description('Whether session is active'),
    
  preferences: Joi.object({
    detailLevel: Joi.string().valid('brief', 'standard', 'detailed').required(),
    focusAreas: Joi.array()
      .items(Joi.string().valid('technical', 'fundamental', 'sentiment', 'news'))
      .min(1)
      .required(),
    includeHistoricalContext: Joi.boolean().required()
  }).optional(),
  
  contextSummary: Joi.object({
    keyTopics: Joi.array().items(Joi.string().max(100)).required(),
    keyInsights: Joi.array().items(Joi.string().max(200)).required(),
    openQuestions: Joi.array().items(Joi.string().max(200)).required()
  }).optional()
});

/**
 * Joi schema for ChatSessionMetadata validation
 */
export const chatSessionMetadataSchema = Joi.object<ChatSessionMetadata>({
  sessionId: ulidSchema
    .required()
    .description('Session identifier (ULID)'),
    
  messageCount: Joi.number()
    .integer()
    .min(0)
    .required()
    .description('Total message count'),
    
  durationMs: Joi.number()
    .integer()
    .min(0)
    .required()
    .description('Session duration'),
    
  satisfactionRating: Joi.number()
    .integer()
    .min(1)
    .max(5)
    .optional()
    .description('User satisfaction rating'),
    
  outcome: Joi.string()
    .valid('resolved', 'ongoing', 'abandoned', 'escalated')
    .optional()
    .description('Session outcome'),
    
  metrics: Joi.object({
    avgResponseTimeMs: Joi.number().integer().min(0).required(),
    userEngagementScore: Joi.number().min(0).max(1).required(),
    accuracyScore: Joi.number().min(0).max(1).optional()
  }).optional()
});

/**
 * Validate a ChatContext object
 */
export function validateChatContext(context: unknown): { isValid: boolean; error?: string; value?: ChatContext } {
  const result = chatContextSchema.validate(context, { abortEarly: false });
  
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
export function validateChatMessage(message: unknown): { isValid: boolean; error?: string; value?: ChatMessage } {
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
export function validateChatSessionMetadata(metadata: unknown): { isValid: boolean; error?: string; value?: ChatSessionMetadata } {
  const result = chatSessionMetadataSchema.validate(metadata, { abortEarly: false });
  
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
export function validateChatMessageType(type: string): type is ChatMessageType {
  return ['user', 'assistant', 'system'].includes(type);
}

/**
 * Create a basic chat message
 */
export function createBasicChatMessage(
  type: ChatMessageType,
  content: string,
  id?: string
): Partial<ChatMessage> {
  return {
    id: id || ulid(),
    type,
    content,
    timestamp: new Date()
  };
}