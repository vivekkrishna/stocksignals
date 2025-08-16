import { Recommendation } from './Recommendation';
/**
 * Types of chat messages
 */
export type ChatMessageType = 'user' | 'assistant' | 'system';
/**
 * Individual chat message
 */
export interface ChatMessage {
    /** Unique message identifier */
    id: string;
    /** Type of message */
    type: ChatMessageType;
    /** Message content */
    content: string;
    /** When the message was sent */
    timestamp: Date;
    /** Optional metadata (e.g., confidence scores, references) */
    metadata?: Record<string, unknown>;
    /** References to specific data points or events */
    references?: {
        eventIds?: string[];
        recommendationIds?: string[];
        dataPoints?: string[];
    };
}
/**
 * Chat session context for stock-specific conversations
 */
export interface ChatContext {
    /** Unique session identifier */
    sessionId: string;
    /** Stock symbol this chat session is focused on */
    symbol: string;
    /** Related stream event IDs that provide context */
    relatedEvents: string[];
    /** Current active recommendation for this stock */
    currentRecommendation?: Recommendation;
    /** Complete conversation history */
    conversationHistory: ChatMessage[];
    /** When this chat session was created */
    createdAt: Date;
    /** Last activity timestamp */
    lastActivity: Date;
    /** Whether this session is still active */
    isActive: boolean;
    /** User preferences for this session */
    preferences?: {
        /** Preferred level of detail in responses */
        detailLevel: 'brief' | 'standard' | 'detailed';
        /** Focus areas for analysis */
        focusAreas: ('technical' | 'fundamental' | 'sentiment' | 'news')[];
        /** Whether to include historical context */
        includeHistoricalContext: boolean;
    };
    /** Context summary for efficient processing */
    contextSummary?: {
        /** Key topics discussed */
        keyTopics: string[];
        /** Important decisions or insights */
        keyInsights: string[];
        /** Unresolved questions or concerns */
        openQuestions: string[];
    };
}
/**
 * Chat session metadata for management and analytics
 */
export interface ChatSessionMetadata {
    /** Session identifier */
    sessionId: string;
    /** Total number of messages */
    messageCount: number;
    /** Session duration in milliseconds */
    durationMs: number;
    /** User satisfaction rating (if provided) */
    satisfactionRating?: number;
    /** Session outcome classification */
    outcome?: 'resolved' | 'ongoing' | 'abandoned' | 'escalated';
    /** Performance metrics */
    metrics?: {
        avgResponseTimeMs: number;
        userEngagementScore: number;
        accuracyScore?: number;
    };
}
//# sourceMappingURL=ChatContext.d.ts.map