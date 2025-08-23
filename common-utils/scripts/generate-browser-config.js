#!/usr/bin/env node

/**
 * Build-time script to generate browser configuration from YAML file
 * This ensures single source of truth from the YAML file
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const YAML_PATH = path.join(__dirname, '../config/multi-source-streams.yaml');
const OUTPUT_PATH = path.join(__dirname, '../src/config/generated-browser-config.ts');

console.log('🔧 Generating browser configuration from YAML...');

try {
  // Read and parse YAML file
  const yamlContent = fs.readFileSync(YAML_PATH, 'utf8');
  const yamlConfig = yaml.load(yamlContent);

  if (!yamlConfig || !yamlConfig.streams) {
    throw new Error('Invalid YAML structure');
  }

  // Transform the configuration
  const transformedConfig = {
    streams: Object.fromEntries(
      Object.entries(yamlConfig.streams).map(([symbol, config]) => [
        symbol,
        {
          name: config.name,
          sector: config.sector,
          sources: config.sources.map(source => {
            // Map source names to DataSourceName enum values
            const sourceNameMap = {
              'benzinga': 'BENZINGA',
              'alpha_vantage': 'ALPHA_VANTAGE',
              'financial_modeling_prep': 'FINANCIAL_MODELING_PREP',
              'seeking_alpha': 'SEEKING_ALPHA',
              'reuters': 'REUTERS'
            };
            return { name: sourceNameMap[source.name] || source.name.toUpperCase() };
          })
        }
      ])
    )
  };

  // Generate TypeScript code
  const tsCode = `/**
 * AUTO-GENERATED FILE - DO NOT EDIT MANUALLY
 * Generated from: common-utils/config/multi-source-streams.yaml
 * Generated at: ${new Date().toISOString()}
 */

import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';

export const GENERATED_BROWSER_CONFIG: MultiSourceConfig = {
  streams: {
${Object.entries(transformedConfig.streams).map(([symbol, config]) => `    ${symbol}: {
      name: "${config.name}",
      sector: "${config.sector}",
      sources: [
${config.sources.map(source => `        { name: DataSourceName.${source.name} }`).join(',\n')}
      ]
    }`).join(',\n')}
  }
};
`;

  // Write the generated file
  fs.writeFileSync(OUTPUT_PATH, tsCode);
  
  console.log('✅ Browser configuration generated successfully');
  console.log(`📄 Output: ${OUTPUT_PATH}`);
  console.log(`📊 Stocks: ${Object.keys(yamlConfig.streams).join(', ')}`);

} catch (error) {
  console.error('❌ Failed to generate browser configuration:', error);
  process.exit(1);
}