export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed',
}

export enum ConnectionMethod {
  WEBSOCKET = 'websocket',
  SSE = 'sse',
  HTTP_POLLING = 'http_polling',
}

export interface WebSocketConfig {
  url: string;
  timeout?: number;
  heartbeatInterval?: number;
  maxQueueSize?: number;
}

export interface SSEConfig {
  url: string;
  timeout?: number;
  retryInterval?: number;
}

export interface ConnectionConfig {
  webSocketConfig?: WebSocketConfig;
  sseConfig?: SSEConfig;
  connectionTimeout: number;
  maxReconnectAttempts: number;
  reconnectDelay: number;
  autoReconnect: boolean;
  connectionMethodOrder: ConnectionMethod[];
}