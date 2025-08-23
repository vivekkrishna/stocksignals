/**
 * Shared dependency injection types for common-utils
 */

export const COMMON_TYPES = {
  // Configuration Services
  MultiSourceConfigService: Symbol.for('MultiSourceConfigService'),
} as const;

export type CommonDITypes = typeof COMMON_TYPES;