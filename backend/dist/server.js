#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Load environment variables first
require("dotenv/config");
require("reflect-metadata"); // Required for inversify
const container_1 = require("./di/container");
const types_1 = require("./di/types");
// Environment configuration
const PORT = parseInt(process.env.PORT || '8080');
const NODE_ENV = process.env.NODE_ENV || 'development';
async function startServer() {
    console.log('🚀 Starting Stock Trading Assistant Server...');
    console.log(`📊 Environment: ${NODE_ENV}`);
    console.log(`🔌 WebSocket Port: ${PORT}`);
    console.log(`📡 Data Mode: ${process.env.SIGNAL_DATA_MODE || 'mock'}`);
    try {
        // Initialize multi-source system
        await (0, container_1.initializeMultiSourceSystem)(container_1.container);
        // Get the signal service from DI container
        const signalService = container_1.container.get(types_1.TYPES.SignalService);
        // Start the service
        await signalService.start();
        console.log('✅ Server started successfully!');
        console.log('🌐 WebSocket endpoint: ws://localhost:' + PORT);
        console.log('📱 Frontend can connect and subscribe to stock symbols');
        // Handle graceful shutdown
        process.on('SIGINT', async () => {
            console.log('\n🛑 Received SIGINT, shutting down gracefully...');
            try {
                await signalService.stop();
                process.exit(0);
            }
            catch (error) {
                console.error('❌ Error during shutdown:', error);
                process.exit(1);
            }
        });
        process.on('SIGTERM', async () => {
            console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
            try {
                await signalService.stop();
                process.exit(0);
            }
            catch (error) {
                console.error('❌ Error during shutdown:', error);
                process.exit(1);
            }
        });
    }
    catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}
// Start the server
startServer().catch((error) => {
    console.error('❌ Unhandled error:', error);
    process.exit(1);
});
//# sourceMappingURL=server.js.map