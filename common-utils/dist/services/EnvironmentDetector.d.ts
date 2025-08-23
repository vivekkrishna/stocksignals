/**
 * Environment detection service
 */
import { IEnvironmentDetector } from '../di/interfaces';
export declare class EnvironmentDetector implements IEnvironmentDetector {
    private environment;
    /**
     * Detect and cache the environment
     */
    private detectEnvironment;
    /**
     * Check if running in browser environment
     */
    isBrowser(): boolean;
    /**
     * Check if running in Node.js environment
     */
    isNode(): boolean;
    /**
     * Get environment type
     */
    getEnvironment(): 'browser' | 'node' | 'unknown';
}
//# sourceMappingURL=EnvironmentDetector.d.ts.map