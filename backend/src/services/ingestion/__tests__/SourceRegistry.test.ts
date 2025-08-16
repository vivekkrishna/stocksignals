import { SourceRegistryImpl } from '../SourceRegistry';
import { ISignalDataSource, DataSourceName } from '@stock-trading-assistant/common-utils';

// Mock data source for testing
class MockDataSource implements ISignalDataSource {
  async connect(): Promise<void> {}
  async disconnect(): Promise<void> {}
  async subscribe(symbol: string): Promise<void> {}
  async unsubscribe(symbol: string): Promise<void> {}
  getConnectionStatus(): 'connected' | 'connecting' | 'disconnected' | 'reconnecting' {
    return 'connected';
  }
  onSignal(callback: (signal: any) => void): void {}
  onConnectionStatusChange(callback: (status: string) => void): void {}
  async getCurrentPrice(symbol: string): Promise<number | null> {
    return 100;
  }
}

describe('SourceRegistryImpl', () => {
  let registry: SourceRegistryImpl;

  beforeEach(() => {
    registry = new SourceRegistryImpl();
  });

  describe('registerSource', () => {
    it('should register a data source factory successfully', () => {
      const factory = () => new MockDataSource();
      
      expect(() => registry.registerSource(DataSourceName.BENZINGA, factory)).not.toThrow();
      expect(registry.getAvailableSources()).toContain(DataSourceName.BENZINGA);
    });

    it('should throw error for empty source name', () => {
      const factory = () => new MockDataSource();
      
      expect(() => registry.registerSource('', factory))
        .toThrow('Source name must be a non-empty string');
    });

    it('should throw error for invalid factory', () => {
      expect(() => registry.registerSource(DataSourceName.BENZINGA, null as any))
        .toThrow('Factory must be a function');
    });

    it('should warn when overriding existing source', () => {
      const factory1 = () => new MockDataSource();
      const factory2 = () => new MockDataSource();
      
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      registry.registerSource(DataSourceName.BENZINGA, factory1);
      registry.registerSource(DataSourceName.BENZINGA, factory2);
      
      expect(consoleSpy).toHaveBeenCalledWith(`⚠️ Overriding existing source factory for: ${DataSourceName.BENZINGA}`);
      
      consoleSpy.mockRestore();
    });
  });

  describe('createSource', () => {
    it('should create data source instance successfully', () => {
      const factory = () => new MockDataSource();
      registry.registerSource(DataSourceName.BENZINGA, factory);
      
      const dataSource = registry.createSource(DataSourceName.BENZINGA);
      
      expect(dataSource).toBeInstanceOf(MockDataSource);
    });

    it('should throw error for unknown source', () => {
      expect(() => registry.createSource('invalid_source'))
        .toThrow('Invalid source name: invalid_source. Valid sources: benzinga, alpha_vantage, financial_modeling_prep, seeking_alpha, reuters');
    });

    it('should throw error if factory throws', () => {
      const factory = () => {
        throw new Error('Factory error');
      };
      registry.registerSource(DataSourceName.BENZINGA, factory);
      
      expect(() => registry.createSource(DataSourceName.BENZINGA))
        .toThrow(`Failed to create data source ${DataSourceName.BENZINGA}: Error: Factory error`);
    });
  });

  describe('getAvailableSources', () => {
    it('should return empty array when no sources registered', () => {
      expect(registry.getAvailableSources()).toEqual([]);
    });

    it('should return all registered source names', () => {
      const factory = () => new MockDataSource();
      
      registry.registerSource(DataSourceName.BENZINGA, factory);
      registry.registerSource(DataSourceName.ALPHA_VANTAGE, factory);
      registry.registerSource(DataSourceName.REUTERS, factory);
      
      const sources = registry.getAvailableSources();
      expect(sources).toHaveLength(3);
      expect(sources).toContain(DataSourceName.BENZINGA);
      expect(sources).toContain(DataSourceName.ALPHA_VANTAGE);
      expect(sources).toContain(DataSourceName.REUTERS);
    });
  });

  describe('hasSource', () => {
    it('should return true for registered source', () => {
      const factory = () => new MockDataSource();
      registry.registerSource(DataSourceName.BENZINGA, factory);
      
      expect(registry.hasSource(DataSourceName.BENZINGA)).toBe(true);
    });

    it('should return false for unregistered source', () => {
      expect(registry.hasSource('unknown_source')).toBe(false);
    });
  });

  describe('unregisterSource', () => {
    it('should unregister existing source', () => {
      const factory = () => new MockDataSource();
      registry.registerSource(DataSourceName.BENZINGA, factory);
      
      expect(registry.hasSource(DataSourceName.BENZINGA)).toBe(true);
      
      const result = registry.unregisterSource(DataSourceName.BENZINGA);
      
      expect(result).toBe(true);
      expect(registry.hasSource(DataSourceName.BENZINGA)).toBe(false);
    });

    it('should return false for non-existent source', () => {
      const result = registry.unregisterSource('unknown_source');
      expect(result).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all registered sources', () => {
      const factory = () => new MockDataSource();
      
      registry.registerSource(DataSourceName.BENZINGA, factory);
      registry.registerSource(DataSourceName.ALPHA_VANTAGE, factory);
      
      expect(registry.getAvailableSources()).toHaveLength(2);
      
      registry.clear();
      
      expect(registry.getAvailableSources()).toHaveLength(0);
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', () => {
      const factory = () => new MockDataSource();
      
      registry.registerSource(DataSourceName.BENZINGA, factory);
      registry.registerSource(DataSourceName.ALPHA_VANTAGE, factory);
      
      const stats = registry.getStats();
      
      expect(stats.totalSources).toBe(2);
      expect(stats.sourceNames).toHaveLength(2);
      expect(stats.sourceNames).toContain(DataSourceName.BENZINGA);
      expect(stats.sourceNames).toContain(DataSourceName.ALPHA_VANTAGE);
    });
  });
});