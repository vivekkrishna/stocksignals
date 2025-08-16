/**
 * Types of events that can occur in the live stream
 */
export type StreamEventType = 'data_ingestion' | 'analysis' | 'recommendation_change' | 'conflict_detected' | 'system_alert' | 'performance_metric';
/**
 * Priority levels for stream events
 */
export declare enum EventPriority {
    LOW = 1,
    MEDIUM = 2,
    HIGH = 3,
    CRITICAL = 4
}
/**
 * Status of event processing
 */
export declare enum EventStatus {
    PENDING = "pending",
    PROCESSING = "processing",
    COMPLETED = "completed",
    FAILED = "failed"
}
/**
 * Data ingestion specific event details
 */
export interface DataIngestionEventDetails {
    source: string;
    dataType: string;
    recordCount: number;
    processingTimeMs: number;
    errors?: string[];
}
/**
 * Analysis event specific details
 */
export interface AnalysisEventDetails {
    analysisType: 'technical' | 'sentiment' | 'fundamental';
    inputDataPoints: number;
    confidence: number;
    processingTimeMs: number;
    keyFindings: string[];
}
/**
 * Recommendation change event details
 */
export interface RecommendationChangeEventDetails {
    previousRecommendation: string;
    newRecommendation: string;
    confidenceChange: number;
    triggeringFactors: string[];
    impactScore: number;
}
/**
 * Conflict detection event details
 */
export interface ConflictDetectionEventDetails {
    conflictType: 'data_mismatch' | 'source_disagreement' | 'anomaly_detected';
    affectedSources: string[];
    conflictSeverity: 'low' | 'medium' | 'high';
    resolutionAction: string;
    conflictDetails: Record<string, unknown>;
}
/**
 * Union type for all possible event details
 */
export type StreamEventDetails = DataIngestionEventDetails | AnalysisEventDetails | RecommendationChangeEventDetails | ConflictDetectionEventDetails | Record<string, unknown>;
/**
 * Core stream event interface for the live activity feed
 */
export interface StreamEvent {
    /** Unique identifier for this event */
    id: string;
    /** When this event occurred */
    timestamp: Date;
    /** Type of event */
    type: StreamEventType;
    /** Stock symbol this event relates to (if applicable) */
    symbol?: string;
    /** Human-readable description of the event */
    description: string;
    /** Detailed event-specific information */
    details: StreamEventDetails;
    /** Priority level for display and processing */
    priority: EventPriority;
    /** Current processing status */
    status: EventStatus;
    /** Tags for filtering and categorization */
    tags: string[];
    /** Related event IDs (for event chains) */
    relatedEvents?: string[];
    /** Duration of the event (for long-running processes) */
    durationMs?: number;
    /** User-facing action items (if any) */
    actionItems?: string[];
}
//# sourceMappingURL=StreamEvent.d.ts.map