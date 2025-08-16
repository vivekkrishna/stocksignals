import { IConnectionStrategy } from '../../../core/interfaces/IConnectionManager';
import { ConnectionMethod } from '../../../../shared/types/connection';
export declare class WebSocketStrategy implements IConnectionStrategy {
    private webSocket?;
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
//# sourceMappingURL=WebSocketStrategy.d.ts.map