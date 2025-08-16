"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const container_1 = require("../di/container");
const types_1 = require("../di/types");
describe('Dependency Injection Integration', () => {
    test('should create container with all dependencies', () => {
        expect(container_1.container).toBeDefined();
        expect(container_1.container.isBound(types_1.TYPES.SignalService)).toBe(true);
        expect(container_1.container.isBound(types_1.TYPES.DataSource)).toBe(true);
        expect(container_1.container.isBound(types_1.TYPES.WebSocketServer)).toBe(true);
    });
    test('should resolve SignalService with dependencies', () => {
        const signalService = container_1.container.get(types_1.TYPES.SignalService);
        expect(signalService).toBeDefined();
        expect(typeof signalService.start).toBe('function');
        expect(typeof signalService.stop).toBe('function');
    });
    test('should resolve DataSource', () => {
        const dataSource = container_1.container.get(types_1.TYPES.DataSource);
        expect(dataSource).toBeDefined();
        expect(typeof dataSource.connect).toBe('function');
        expect(typeof dataSource.subscribe).toBe('function');
    });
    test('should resolve WebSocketServer', () => {
        const webSocketServer = container_1.container.get(types_1.TYPES.WebSocketServer);
        expect(webSocketServer).toBeDefined();
        expect(typeof webSocketServer.start).toBe('function');
        expect(typeof webSocketServer.broadcast).toBe('function');
    });
    test('should use mock data source in test environment', () => {
        const dataSource = container_1.container.get(types_1.TYPES.DataSource);
        expect(dataSource.constructor.name).toBe('MockSignalDataSource');
    });
});
//# sourceMappingURL=di-integration.test.js.map