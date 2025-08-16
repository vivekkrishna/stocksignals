import Joi from 'joi';
import { ulid } from 'ulid';
import { ulidSchema, ulidArraySchema } from './utils';
import {
  StreamEvent,
  StreamEventType,
  EventPriority,
  EventStatus,
  StreamEventDetails,
  DataIngestionEventDetails,
  AnalysisEventDetails,
  RecommendationChangeEventDetails,
  ConflictDetectionEventDetails
} from '../interfaces/StreamEvent';

/**
 * Joi schema for DataIngestionEventDetails
 */
const dataIngestionEventDetailsSchema = Joi.object<DataIngestionEventDetails>({
  source: Joi.string().required(),
  dataType: Joi.string().required(),
  recordCount: Joi.number().integer().min(0).required(),
  processingTimeMs: Joi.number().integer().min(0).required(),
  errors: Joi.array().items(Joi.string()).optional()
});

/**
 * Joi schema for AnalysisEventDetails
 */
const analysisEventDetailsSchema = Joi.object<AnalysisEventDetails>({
  analysisType: Joi.string().valid('technical', 'sentiment', 'fundamental').required(),
  inputDataPoints: Joi.number().integer().min(0).required(),
  confidence: Joi.number().min(0).max(1).required(),
  processingTimeMs: Joi.number().integer().min(0).required(),
  keyFindings: Joi.array().items(Joi.string()).required()
});

/**
 * Joi schema for RecommendationChangeEventDetails
 */
const recommendationChangeEventDetailsSchema = Joi.object<RecommendationChangeEventDetails>({
  previousRecommendation: Joi.string().valid('BUY', 'SELL', 'HOLD').required(),
  newRecommendation: Joi.string().valid('BUY', 'SELL', 'HOLD').required(),
  confidenceChange: Joi.number().min(-1).max(1).required(),
  triggeringFactors: Joi.array().items(Joi.string()).min(1).required(),
  impactScore: Joi.number().min(0).max(1).required()
});

/**
 * Joi schema for ConflictDetectionEventDetails
 */
const conflictDetectionEventDetailsSchema = Joi.object<ConflictDetectionEventDetails>({
  conflictType: Joi.string().valid('data_mismatch', 'source_disagreement', 'anomaly_detected').required(),
  affectedSources: Joi.array().items(Joi.string()).min(1).required(),
  conflictSeverity: Joi.string().valid('low', 'medium', 'high').required(),
  resolutionAction: Joi.string().required(),
  conflictDetails: Joi.object().required()
});

/**
 * Joi schema for StreamEvent validation
 */
export const streamEventSchema = Joi.object<StreamEvent>({
  id: ulidSchema
    .required()
    .description('Unique event identifier (ULID)'),

  timestamp: Joi.date()
    .required()
    .description('When event occurred'),

  type: Joi.string()
    .valid('data_ingestion', 'analysis', 'recommendation_change', 'conflict_detected', 'system_alert', 'performance_metric')
    .required()
    .description('Type of event'),

  symbol: Joi.string()
    .pattern(/^[A-Z]{1,5}$/)
    .optional()
    .description('Related stock symbol'),

  description: Joi.string()
    .min(1)
    .max(500)
    .required()
    .description('Human-readable description'),

  details: Joi.alternatives()
    .try(
      dataIngestionEventDetailsSchema,
      analysisEventDetailsSchema,
      recommendationChangeEventDetailsSchema,
      conflictDetectionEventDetailsSchema,
      Joi.object() // Generic object for other event types
    )
    .required()
    .description('Event-specific details'),

  priority: Joi.number()
    .valid(...Object.values(EventPriority).filter(v => typeof v === 'number'))
    .required()
    .description('Event priority level'),

  status: Joi.string()
    .valid(...Object.values(EventStatus))
    .required()
    .description('Processing status'),

  tags: Joi.array()
    .items(Joi.string().max(50))
    .max(20)
    .required()
    .description('Tags for filtering'),

  relatedEvents: ulidArraySchema
    .optional()
    .description('Related event IDs (ULIDs)'),

  durationMs: Joi.number()
    .integer()
    .min(0)
    .optional()
    .description('Event duration'),

  actionItems: Joi.array()
    .items(Joi.string().max(200))
    .max(10)
    .optional()
    .description('User-facing action items')
});

/**
 * Validate a StreamEvent object
 */
export function validateStreamEvent(event: unknown): { isValid: boolean; error?: string; value?: StreamEvent } {
  const result = streamEventSchema.validate(event, { abortEarly: false });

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
export function validateStreamEventType(type: string): type is StreamEventType {
  return ['data_ingestion', 'analysis', 'recommendation_change', 'conflict_detected', 'system_alert', 'performance_metric'].includes(type);
}

/**
 * Validate event priority
 */
export function validateEventPriority(priority: number): priority is EventPriority {
  return Object.values(EventPriority).includes(priority);
}

/**
 * Validate event status
 */
export function validateEventStatus(status: string): status is EventStatus {
  return Object.values(EventStatus).includes(status as EventStatus);
}

/**
 * Create a basic stream event with required fields
 */
export function createBasicStreamEvent(
  type: StreamEventType,
  description: string,
  details: StreamEventDetails,
  priority: EventPriority = EventPriority.MEDIUM
): Partial<StreamEvent> {
  return {
    id: ulid(),
    timestamp: new Date(),
    type,
    description,
    details,
    priority,
    status: EventStatus.PENDING,
    tags: []
  };
}