import { injectable } from 'inversify';

import { IConnectionStrategy } from '../../../core/interfaces/IConnectionManager';
import { ConnectionMethod } from '../../../../shared/types/connection';

@injectable()
export class WebSocketStrategy implements IConnectionStrategy {
  private webSocket?: WebSocket;
  private readonly method = ConnectionMethod.WEBSOCKET;

  async connect(config: { url: string; timeout?: number }): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const WebSocketClass = (global as any).WebSocket;
        if (!WebSocketClass) {
          throw new Error('WebSocket not available');
        }

        this.webSocket = new WebSocketClass(config.url);

        const timeout = setTimeout(() => {
          reject(new Error('WebSocket connection timeout'));
        }, config.timeout ?? 30000);

        this.webSocket.onopen = (): void => {
          clearTimeout(timeout);
          resolve();
        };

        this.webSocket.onerror = (): void => {
          clearTimeout(timeout);
          reject(new Error('WebSocket connection failed'));
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  async disconnect(): Promise<void> {
    if (this.webSocket) {
      this.webSocket.close();
      this.webSocket = undefined;
    }
  }

  async isHealthy(): Promise<boolean> {
    return this.webSocket?.readyState === 1; // WebSocket.OPEN
  }

  getMethod(): ConnectionMethod {
    return this.method;
  }

  onMessage(callback: (data: any) => void): void {
    if (this.webSocket) {
      this.webSocket.onmessage = (event): void => {
        try {
          const data = JSON.parse(event.data);
          callback(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };
    }
  }
}