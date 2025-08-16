module.exports = {
  displayName: 'Integration Tests',
  testMatch: ['<rootDir>/**/*.test.ts'],
  testEnvironment: 'node',
  preset: 'ts-jest',
  roots: ['<rootDir>'],
  testTimeout: 30000, // Longer timeout for integration tests
  setupFilesAfterEnv: ['<rootDir>/setup.ts'],
  collectCoverageFrom: [
    '../services/**/*.ts',
    '!../services/**/*.test.ts',
    '!../services/**/__tests__/**'
  ],
  coverageDirectory: '../coverage/integration',
  verbose: true
};