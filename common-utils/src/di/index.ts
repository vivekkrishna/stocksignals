/**
 * Shared dependency injection module exports
 */

// Types and interfaces
export * from './types';
export * from './interfaces';

// Container and services
export * from './container';

// Service implementations (for extending in other packages)
export { MultiSourceConfigService } from '../services/MultiSourceConfigService';
export { BrowserConfigService } from '../services/BrowserConfigService';

// Note: YamlConfigDeserializer is not exported to avoid Node.js dependencies in browser builds