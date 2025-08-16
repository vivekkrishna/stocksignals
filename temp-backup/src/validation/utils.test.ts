import { ulid } from 'ulid';
import { isValidULID, ULID_PATTERN, ulidSchema } from './utils';

describe('ULID Utilities', () => {
  test('should validate valid ULIDs', () => {
    const validUlid = ulid();
    expect(isValidULID(validUlid)).toBe(true);
    
    // Test with known valid ULID format
    expect(isValidULID('01ARZ3NDEKTSV4RRFFQ69G5FAV')).toBe(true);
  });

  test('should reject invalid ULIDs', () => {
    expect(isValidULID('invalid')).toBe(false);
    expect(isValidULID('123e4567-e89b-12d3-a456-426614174000')).toBe(false); // UUID format
    expect(isValidULID('01ARZ3NDEKTSV4RRFFQ69G5FA')).toBe(false); // Too short
    expect(isValidULID('01ARZ3NDEKTSV4RRFFQ69G5FAVV')).toBe(false); // Too long
    expect(isValidULID('01ARZ3NDEKTSV4RRFFQ69G5FAl')).toBe(false); // Invalid character (lowercase l)
  });

  test('should validate ULIDs with Joi schema', () => {
    const validUlid = ulid();
    const result = ulidSchema.validate(validUlid);
    expect(result.error).toBeUndefined();
    expect(result.value).toBe(validUlid);
  });

  test('should reject invalid ULIDs with Joi schema', () => {
    const result = ulidSchema.validate('invalid-ulid');
    expect(result.error).toBeDefined();
    expect(result.error?.message).toContain('pattern');
  });

  test('ULID pattern should match expected format', () => {
    const validUlid = ulid();
    expect(ULID_PATTERN.test(validUlid)).toBe(true);
    expect(validUlid).toHaveLength(26);
  });

  test('ULIDs should be time-ordered', async () => {
    const ulid1 = ulid();
    // Small delay to ensure different timestamp
    await new Promise(resolve => setTimeout(resolve, 1));
    const ulid2 = ulid();
    
    // ULIDs should be lexicographically sortable by time
    expect(ulid1 <= ulid2).toBe(true);
  });

  test('should demonstrate ULID benefits over UUID', () => {
    const ulid1 = ulid();
    
    // ULIDs are shorter than UUIDs
    expect(ulid1.length).toBe(26); // vs 36 for UUID
    
    // ULIDs use Crockford's Base32 (no ambiguous characters)
    expect(/^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]+$/.test(ulid1)).toBe(true);
    
    // ULIDs are case-insensitive and URL-safe (no lowercase or ambiguous chars)
    expect(ulid1).not.toMatch(/[il]/); // No ambiguous lowercase characters
  });
});