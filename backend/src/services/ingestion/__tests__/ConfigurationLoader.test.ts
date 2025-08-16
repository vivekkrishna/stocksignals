import { ConfigurationLoader } from '../ConfigurationLoader';
import { DataSourceName } from '@stock-trading-assistant/common-utils';
import * as fs from 'fs';
import * as path from 'path';

// Mock fs module
jest.mock('fs');
const mockFs = fs as jest.Mocked<typeof fs>;

describe('ConfigurationLoader', () => {
  let configLoader: ConfigurationLoader;

  beforeEach(() => {
    configLoader = new ConfigurationLoader();
    jest.clearAllMocks();
  });

  describe('loadDefault', () => {
    it('should load default configuration successfully', async () => {
      const config = await configLoader.loadDefault();

      expect(config).toBeDefined();
      expect(config.streams).toBeDefined();
      expect(Object.keys(config.streams)).toContain('AAPL');
      expect(Object.keys(config.streams)).toContain('TSLA');
      expect(Object.keys(config.streams)).toContain('NVDA');
    });

    it('should have valid source configurations', async () => {
      const config = await configLoader.loadDefault();

      // Check AAPL configuration
      expect(config.streams.AAPL.sources).toHaveLength(2);
      expect(config.streams.AAPL.sources[0].name).toBe(DataSourceName.BENZINGA);
      expect(config.streams.AAPL.sources[1].name).toBe(DataSourceName.ALPHA_VANTAGE);

      // Check TSLA configuration
      expect(config.streams.TSLA.sources).toHaveLength(2);
      expect(config.streams.TSLA.sources[0].name).toBe(DataSourceName.BENZINGA);
      expect(config.streams.TSLA.sources[1].name).toBe(DataSourceName.FINANCIAL_MODELING_PREP);

      // Check NVDA configuration
      expect(config.streams.NVDA.sources).toHaveLength(1);
      expect(config.streams.NVDA.sources[0].name).toBe(DataSourceName.BENZINGA);
    });
  });

  describe('loadFromFile', () => {
    it('should load configuration from YAML file successfully', async () => {
      const mockYamlContent = `
streams:
  AAPL:
    sources:
      - name: benzinga
      - name: alpha_vantage
`;

      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(mockYamlContent);

      const config = await configLoader.loadFromFile('test-config.yaml');

      expect(config).toBeDefined();
      expect(config.streams.AAPL).toBeDefined();
      expect(config.streams.AAPL.sources).toHaveLength(2);
    });

    it('should throw error if file does not exist', async () => {
      mockFs.existsSync.mockReturnValue(false);

      await expect(configLoader.loadFromFile('nonexistent.yaml'))
        .rejects.toThrow('Configuration file not found');
    });

    it('should throw error for invalid YAML', async () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue('invalid: yaml: content: [');

      await expect(configLoader.loadFromFile('invalid.yaml'))
        .rejects.toThrow();
    });
  });

  describe('validation', () => {
    it('should reject configuration without streams', async () => {
      const invalidConfig = {} as any;

      await expect(async () => {
        const loader = new ConfigurationLoader();
        // Access private method for testing
        (loader as any).validateConfiguration(invalidConfig);
      }).rejects.toThrow('Configuration must have a "streams" object');
    });

    it('should reject stock configuration without sources', async () => {
      const invalidConfig = {
        streams: {
          AAPL: {}
        }
      } as any;

      await expect(async () => {
        const loader = new ConfigurationLoader();
        (loader as any).validateConfiguration(invalidConfig);
      }).rejects.toThrow('Stock AAPL must have a "sources" array');
    });

    it('should reject source without name', async () => {
      const invalidConfig = {
        streams: {
          AAPL: {
            sources: [{}]
          }
        }
      } as any;

      await expect(async () => {
        const loader = new ConfigurationLoader();
        (loader as any).validateConfiguration(invalidConfig);
      }).rejects.toThrow('Source 0 for AAPL must have a non-empty "name" string');
    });

    it('should reject invalid source name', async () => {
      const invalidConfig = {
        streams: {
          AAPL: {
            sources: [{ name: 'invalid_source_name' }]
          }
        }
      };

      await expect(async () => {
        const loader = new ConfigurationLoader();
        (loader as any).validateConfiguration(invalidConfig);
      }).rejects.toThrow('Invalid source name "invalid_source_name" for AAPL. Valid sources: benzinga, alpha_vantage, financial_modeling_prep, seeking_alpha, reuters');
    });
  });

  describe('utility methods', () => {
    it('should get configured stocks', async () => {
      const config = await configLoader.loadDefault();
      const stocks = configLoader.getConfiguredStocks(config);

      expect(stocks).toContain('AAPL');
      expect(stocks).toContain('TSLA');
      expect(stocks).toContain('NVDA');
    });

    it('should get stock sources', async () => {
      const config = await configLoader.loadDefault();
      const sources = configLoader.getStockSources(config, 'AAPL');

      expect(sources).toHaveLength(2);
      expect(sources[0].name).toBe(DataSourceName.BENZINGA);
      expect(sources[1].name).toBe(DataSourceName.ALPHA_VANTAGE);
    });

    it('should throw error for unknown stock', async () => {
      const config = await configLoader.loadDefault();

      expect(() => configLoader.getStockSources(config, 'UNKNOWN'))
        .toThrow('No configuration found for stock: UNKNOWN');
    });

    it('should get all unique source names', async () => {
      const config = await configLoader.loadDefault();
      const sourceNames = configLoader.getAllSourceNames(config);

      expect(sourceNames).toContain(DataSourceName.BENZINGA);
      expect(sourceNames).toContain(DataSourceName.ALPHA_VANTAGE);
      expect(sourceNames).toContain(DataSourceName.FINANCIAL_MODELING_PREP);
      
      // Should not have duplicates
      const uniqueNames = [...new Set(sourceNames)];
      expect(sourceNames).toHaveLength(uniqueNames.length);
    });
  });
});