import Joi from 'joi';

/**
 * ULID validation pattern
 * ULIDs are 26 characters long and use Crockford's Base32 encoding
 */
export const ULID_PATTERN = /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{26}$/;

/**
 * Joi schema for ULID validation
 */
export const ulidSchema = Joi.string()
    .pattern(ULID_PATTERN)
    .length(26)
    .description('ULID identifier');

/**
 * Validate if a string is a valid ULID
 */
export function isValidULID(id: string): boolean {
    return ULID_PATTERN.test(id);
}

/**
 * Joi schema for arrays of ULIDs
 */
export const ulidArraySchema = Joi.array().items(ulidSchema);