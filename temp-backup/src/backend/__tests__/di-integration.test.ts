import 'reflect-metadata';
import { container } from '../di/container';
import { TYPES } from '../di/types';
import { ISignalService, ISignalDataSource, IWebSocketServer } from '../di/interfaces';

describe('Dependency Injection Integration', () => {
  
  test('should create container with all dependencies', () => {
    expect(container).toBeDefined();
    expect(container.isBound(TYPES.SignalService)).toBe(true);
    expect(container.isBound(TYPES.DataSource)).toBe(true);
    expect(container.isBound(TYPES.WebSocketServer)).toBe(true);
  });

  test('should resolve SignalService with dependencies', () => {
    const signalService = container.get<ISignalService>(TYPES.SignalService);
    expect(signalService).toBeDefined();
    expect(typeof signalService.start).toBe('function');
    expect(typeof signalService.stop).toBe('function');
  });

  test('should resolve DataSource', () => {
    const dataSource = container.get<ISignalDataSource>(TYPES.DataSource);
    expect(dataSource).toBeDefined();
    expect(typeof dataSource.connect).toBe('function');
    expect(typeof dataSource.subscribe).toBe('function');
  });

  test('should resolve WebSocketServer', () => {
    const webSocketServer = container.get<IWebSocketServer>(TYPES.WebSocketServer);
    expect(webSocketServer).toBeDefined();
    expect(typeof webSocketServer.start).toBe('function');
    expect(typeof webSocketServer.broadcast).toBe('function');
  });

  test('should use mock data source in test environment', () => {
    const dataSource = container.get<ISignalDataSource>(TYPES.DataSource);
    expect(dataSource.constructor.name).toBe('MockSignalDataSource');
  });
});