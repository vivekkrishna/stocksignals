#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const config = require('../quality-gates.config.js');

class ArchitectureValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
  }

  validateFileSize(filePath, content) {
    const lines = content.split('\n').filter(line => line.trim() !== '').length;
    if (lines > config.maxFileSize) {
      this.errors.push(`${filePath}: File too large (${lines} lines, max ${config.maxFileSize})`);
    }
  }

  validateImports(filePath, content) {
    const relativePath = path.relative(process.cwd(), filePath);
    const dirPath = path.dirname(relativePath);
    
    // Check import rules
    const allowedImports = config.allowedImports[dirPath] || [];
    const importRegex = /import.*from\s+['"]([^'"]+)['"]/g;
    let match;
    
    while ((match = importRegex.exec(content)) !== null) {
      const importPath = match[1];
      if (importPath.startsWith('./') || importPath.startsWith('../')) {
        continue; // Relative imports are OK within same module
      }
      
      if (importPath.startsWith('src/')) {
        const isAllowed = allowedImports.some(allowed => importPath.startsWith(allowed));
        if (!isAllowed) {
          this.errors.push(`${filePath}: Forbidden import '${importPath}' from '${dirPath}'`);
        }
      }
    }
  }

  validatePatterns(filePath, content) {
    config.forbiddenPatterns.forEach(({ pattern, message, exclude = [] }) => {
      const shouldExclude = exclude.some(ex => filePath.includes(ex));
      if (shouldExclude) return;
      
      if (pattern.test(content)) {
        this.errors.push(`${filePath}: ${message}`);
      }
    });
  }

  validateFile(filePath) {
    if (!filePath.endsWith('.ts') || filePath.includes('node_modules')) {
      return;
    }

    try {
      const content = fs.readFileSync(filePath, 'utf8');
      this.validateFileSize(filePath, content);
      this.validateImports(filePath, content);
      this.validatePatterns(filePath, content);
    } catch (error) {
      this.warnings.push(`Could not validate ${filePath}: ${error.message}`);
    }
  }

  validateDirectory(dirPath) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        this.validateDirectory(fullPath);
      } else if (entry.isFile()) {
        this.validateFile(fullPath);
      }
    }
  }

  run() {
    console.log('🏗️  Validating architecture...');
    
    this.validateDirectory('./src');
    
    if (this.warnings.length > 0) {
      console.log('\n⚠️  Warnings:');
      this.warnings.forEach(warning => console.log(`  ${warning}`));
    }
    
    if (this.errors.length > 0) {
      console.log('\n❌ Architecture violations:');
      this.errors.forEach(error => console.log(`  ${error}`));
      process.exit(1);
    }
    
    console.log('✅ Architecture validation passed!');
  }
}

const validator = new ArchitectureValidator();
validator.run();