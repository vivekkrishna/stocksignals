import { StreamEvent, StreamEventType, EventPriority, EventStatus, StreamEventDetails } from '../interfaces/StreamEvent';
/**
 * Joi schema for StreamEvent validation
 */
export declare const streamEventSchema: any;
/**
 * Validate a StreamEvent object
 */
export declare function validateStreamEvent(event: unknown): {
    isValid: boolean;
    error?: string;
    value?: StreamEvent;
};
/**
 * Validate stream event type
 */
export declare function validateStreamEventType(type: string): type is StreamEventType;
/**
 * Validate event priority
 */
export declare function validateEventPriority(priority: number): priority is EventPriority;
/**
 * Validate event status
 */
export declare function validateEventStatus(status: string): status is EventStatus;
/**
 * Create a basic stream event with required fields
 */
export declare function createBasicStreamEvent(type: StreamEventType, description: string, details: StreamEventDetails, priority?: EventPriority): Partial<StreamEvent>;
//# sourceMappingURL=streamEventValidation.d.ts.map