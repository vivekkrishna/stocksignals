/**
 * Integration Test Setup
 * 
 * This file runs before all integration tests to set up the testing environment
 */

// Extend Jest timeout for integration tests
jest.setTimeout(60000);

// Mock console methods to reduce noise in integration tests
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;

beforeAll(() => {
  // Only show important logs during tests
  console.log = (...args: any[]) => {
    if (args[0]?.includes('✅') || args[0]?.includes('❌') || args[0]?.includes('🔍')) {
      originalConsoleLog(...args);
    }
  };
  
  console.warn = (...args: any[]) => {
    // Show warnings
    originalConsoleWarn(...args);
  };
  
  console.error = (...args: any[]) => {
    // Show errors
    originalConsoleError(...args);
  };
});

afterAll(() => {
  // Restore original console methods
  console.log = originalConsoleLog;
  console.warn = originalConsoleWarn;
  console.error = originalConsoleError;
});

// Global test utilities for integration tests
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeValidStockSymbol(): R;
      toBeValidTimestamp(): R;
    }
  }
}

// Custom matchers for integration tests
expect.extend({
  toBeValidStockSymbol(received: string) {
    const isValid = /^[A-Z]{1,5}$/.test(received);
    return {
      message: () => `expected ${received} to be a valid stock symbol (1-5 uppercase letters)`,
      pass: isValid,
    };
  },
  
  toBeValidTimestamp(received: Date) {
    const isValid = received instanceof Date && !isNaN(received.getTime());
    const isRecent = isValid && (Date.now() - received.getTime()) < 24 * 60 * 60 * 1000; // Within 24 hours
    return {
      message: () => `expected ${received} to be a valid recent timestamp`,
      pass: isValid && isRecent,
    };
  },
});

export {};