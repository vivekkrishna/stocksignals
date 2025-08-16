import { Container } from 'inversify';
export declare function createContainer(): Container;
/**
 * Initialize the multi-source system by registering all data source implementations
 */
export declare function initializeMultiSourceSystem(container: Container): Promise<void>;
export declare const container: Container;
//# sourceMappingURL=container.d.ts.map