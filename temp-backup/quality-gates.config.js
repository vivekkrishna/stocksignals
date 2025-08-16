module.exports = {
  // File size limits
  maxFileSize: 200, // lines
  maxFunctionSize: 50, // lines
  
  // Complexity limits
  maxCyclomaticComplexity: 10,
  maxCognitiveComplexity: 15,
  maxDepth: 4,
  maxParameters: 4,
  
  // Architecture rules
  forbiddenPatterns: [
    {
      pattern: /class.*extends.*extends/g,
      message: 'Multiple inheritance not allowed'
    },
    {
      pattern: /new\s+[A-Z][a-zA-Z]*\(/g,
      message: 'Direct instantiation discouraged, use dependency injection',
      exclude: ['test', 'spec']
    }
  ],
  
  // Test coverage requirements
  coverage: {
    statements: 80,
    branches: 75,
    functions: 80,
    lines: 80
  },
  
  // Import rules
  allowedImports: {
    'src/backend/core': ['src/shared'],
    'src/backend/infrastructure': ['src/backend/core', 'src/shared'],
    'src/frontend': ['src/shared'],
    'src/shared': []
  }
};