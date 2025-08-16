import { IWebSocketServer, IWebSocketServerConfig } from '@stock-trading-assistant/common-utils';
export declare class WebSocketServerImpl implements IWebSocketServer {
    private server?;
    private clients;
    private heartbeatInterval?;
    private config;
    private onClientConnectCallback?;
    private onClientDisconnectCallback?;
    private onClientSubscribeCallback?;
    private onClientUnsubscribeCallback?;
    constructor(config: IWebSocketServerConfig);
    start(port: number, httpServer?: any): Promise<void>;
    stop(): Promise<void>;
    broadcast(message: any): void;
    broadcastToSubscribers(symbol: string, message: any): void;
    getConnectedClients(): number;
    onClientConnect(callback: (clientId: string) => void): void;
    onClientDisconnect(callback: (clientId: string) => void): void;
    onClientSubscribe(callback: (clientId: string, symbol: string) => void): void;
    onClientUnsubscribe(callback: (clientId: string, symbol: string) => void): void;
    private sendToClient;
    private handleClientConnection;
    private handleClientMessage;
    private startHeartbeat;
    private generateClientId;
}
//# sourceMappingURL=WebSocketServerImpl.d.ts.map