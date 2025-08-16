import { injectable } from 'inversify';

import { IConnectionStrategy } from '../../../core/interfaces/IConnectionManager';
import { ConnectionMethod } from '../../../../shared/types/connection';

@injectable()
export class SSEStrategy implements IConnectionStrategy {
  private eventSource?: EventSource;
  private readonly method = ConnectionMethod.SSE;

  async connect(config: { url: string; timeout?: number }): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const EventSourceClass = (global as any).EventSource;
        if (!EventSourceClass) {
          throw new Error('EventSource not available');
        }

        this.eventSource = new EventSourceClass(config.url);

        const timeout = setTimeout(() => {
          reject(new Error('SSE connection timeout'));
        }, config.timeout ?? 30000);

        this.eventSource.onopen = (): void => {
          clearTimeout(timeout);
          resolve();
        };

        this.eventSource.onerror = (): void => {
          clearTimeout(timeout);
          reject(new Error('SSE connection failed'));
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  async disconnect(): Promise<void> {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = undefined;
    }
  }

  async isHealthy(): Promise<boolean> {
    return this.eventSource?.readyState === 1; // EventSource.OPEN
  }

  getMethod(): ConnectionMethod {
    return this.method;
  }

  onMessage(callback: (data: any) => void): void {
    if (this.eventSource) {
      this.eventSource.onmessage = (event): void => {
        try {
          const data = JSON.parse(event.data);
          callback(data);
        } catch (error) {
          console.error('Failed to parse SSE message:', error);
        }
      };
    }
  }
}