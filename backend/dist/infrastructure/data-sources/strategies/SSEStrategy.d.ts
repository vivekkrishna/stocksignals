import { IConnectionStrategy } from '../../../core/interfaces/IConnectionManager';
import { ConnectionMethod } from '../../../../shared/types/connection';
export declare class SSEStrategy implements IConnectionStrategy {
    private eventSource?;
    private readonly method;
    connect(config: {
        url: string;
        timeout?: number;
    }): Promise<void>;
    disconnect(): Promise<void>;
    isHealthy(): Promise<boolean>;
    getMethod(): ConnectionMethod;
    onMessage(callback: (data: any) => void): void;
}
//# sourceMappingURL=SSEStrategy.d.ts.map