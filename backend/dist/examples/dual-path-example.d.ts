/**
 * Example usage of the Dual-Path Signal Processing System
 *
 * This example demonstrates how to:
 * 1. Set up the dual-path processor
 * 2. Process earnings data through both fast and comprehensive paths
 * 3. Handle progressive enhancement with event callbacks
 * 4. Monitor performance metrics
 */
import { DualPathSignalProcessor } from '../services/DualPathSignalProcessor';
declare function setupDualPathProcessor(): Promise<DualPathSignalProcessor>;
declare function processAppleEarningsBeat(processor: DualPathSignalProcessor): Promise<import("../services/DualPathSignalProcessor").DualPathResult>;
declare function processTeslaEarningsMiss(processor: DualPathSignalProcessor): Promise<import("../services/DualPathSignalProcessor").DualPathResult>;
declare function monitorPerformance(processor: DualPathSignalProcessor): Promise<void>;
declare function runExample(): Promise<void>;
export { setupDualPathProcessor, processAppleEarningsBeat, processTeslaEarningsMiss, monitorPerformance, runExample };
//# sourceMappingURL=dual-path-example.d.ts.map