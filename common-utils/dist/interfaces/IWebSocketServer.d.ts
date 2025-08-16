export interface IWebSocketServer {
    start(port: number, httpServer?: any): Promise<void>;
    stop(): Promise<void>;
    broadcast(message: any): void;
    broadcastToSubscribers(symbol: string, message: any): void;
    getConnectedClients(): number;
    onClientConnect(callback: (clientId: string) => void): void;
    onClientDisconnect(callback: (clientId: string) => void): void;
    onClientSubscribe(callback: (clientId: string, symbol: string) => void): void;
    onClientUnsubscribe(callback: (clientId: string, symbol: string) => void): void;
}
export interface IWebSocketServerConfig {
    port: number;
    heartbeatInterval?: number;
    maxConnections?: number;
    enableCors?: boolean;
    corsOrigins?: string[];
}
//# sourceMappingURL=IWebSocketServer.d.ts.map