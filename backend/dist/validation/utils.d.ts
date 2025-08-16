/**
 * ULID validation pattern
 * ULIDs are 26 characters long and use Crockford's Base32 encoding
 */
export declare const ULID_PATTERN: RegExp;
/**
 * Joi schema for ULID validation
 */
export declare const ulidSchema: any;
/**
 * Validate if a string is a valid ULID
 */
export declare function isValidULID(id: string): boolean;
/**
 * Joi schema for arrays of ULIDs
 */
export declare const ulidArraySchema: any;
//# sourceMappingURL=utils.d.ts.map