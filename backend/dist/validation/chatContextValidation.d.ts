import { ChatContext, ChatMessage, ChatMessageType, ChatSessionMetadata } from '../interfaces/ChatContext';
/**
 * Joi schema for ChatContext validation
 */
export declare const chatContextSchema: any;
/**
 * Joi schema for ChatSessionMetadata validation
 */
export declare const chatSessionMetadataSchema: any;
/**
 * Validate a ChatContext object
 */
export declare function validateChatContext(context: unknown): {
    isValid: boolean;
    error?: string;
    value?: ChatContext;
};
/**
 * Validate a ChatMessage object
 */
export declare function validateChatMessage(message: unknown): {
    isValid: boolean;
    error?: string;
    value?: ChatMessage;
};
/**
 * Validate a ChatSessionMetadata object
 */
export declare function validateChatSessionMetadata(metadata: unknown): {
    isValid: boolean;
    error?: string;
    value?: ChatSessionMetadata;
};
/**
 * Validate chat message type
 */
export declare function validateChatMessageType(type: string): type is ChatMessageType;
/**
 * Create a basic chat message
 */
export declare function createBasicChatMessage(type: ChatMessageType, content: string, id?: string): Partial<ChatMessage>;
//# sourceMappingURL=chatContextValidation.d.ts.map