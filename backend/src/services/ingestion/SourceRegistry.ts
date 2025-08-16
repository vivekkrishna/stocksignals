import { injectable } from 'inversify';
import { SourceRegistry, ISignalDataSource, DataSourceName } from '@stock-trading-assistant/common-utils';

type DataSourceFactory = () => ISignalDataSource;

@injectable()
export class SourceRegistryImpl implements SourceRegistry {
  private factories = new Map<DataSourceName, DataSourceFactory>();

  /**
   * Register a data source factory
   */
  registerSource(name: string, factory: DataSourceFactory): void {
    // Convert string to enum for validation
    const enumName = this.validateAndConvertSourceName(name);

    if (!factory || typeof factory !== 'function') {
      throw new Error('Factory must be a function');
    }

    if (this.factories.has(enumName)) {
      console.warn(`⚠️ Overriding existing source factory for: ${enumName}`);
    }

    this.factories.set(enumName, factory);
    console.log(`📝 Registered data source factory: ${enumName}`);
  }

  /**
   * Create a data source instance
   */
  createSource(name: string): ISignalDataSource {
    const enumName = this.validateAndConvertSourceName(name);
    const factory = this.factories.get(enumName);
    
    if (!factory) {
      const availableSources = Array.from(this.factories.keys()).join(', ');
      throw new Error(
        `Unknown data source: ${name}. Available sources: ${availableSources || 'none'}`
      );
    }

    try {
      const dataSource = factory();
      console.log(`🏭 Created data source instance: ${enumName}`);
      return dataSource;
    } catch (error) {
      console.error(`❌ Failed to create data source ${enumName}:`, error);
      throw new Error(`Failed to create data source ${enumName}: ${error}`);
    }
  }

  /**
   * Get list of available source names
   */
  getAvailableSources(): string[] {
    return Array.from(this.factories.keys());
  }

  /**
   * Check if a source is registered
   */
  hasSource(name: string): boolean {
    try {
      const enumName = this.validateAndConvertSourceName(name);
      return this.factories.has(enumName);
    } catch {
      return false;
    }
  }

  /**
   * Unregister a data source factory
   */
  unregisterSource(name: string): boolean {
    try {
      const enumName = this.validateAndConvertSourceName(name);
      const existed = this.factories.delete(enumName);
      if (existed) {
        console.log(`🗑️ Unregistered data source factory: ${enumName}`);
      }
      return existed;
    } catch {
      return false;
    }
  }

  /**
   * Clear all registered sources
   */
  clear(): void {
    const count = this.factories.size;
    this.factories.clear();
    console.log(`🧹 Cleared ${count} registered data source factories`);
  }

  /**
   * Get registration statistics
   */
  getStats(): { totalSources: number; sourceNames: string[] } {
    return {
      totalSources: this.factories.size,
      sourceNames: this.getAvailableSources()
    };
  }

  /**
   * Validate and convert string to DataSourceName enum
   */
  private validateAndConvertSourceName(name: string): DataSourceName {
    if (!name || typeof name !== 'string' || name.trim() === '') {
      throw new Error('Source name must be a non-empty string');
    }

    // Check if the name is a valid enum value
    const validSourceNames = Object.values(DataSourceName) as string[];
    if (!validSourceNames.includes(name)) {
      throw new Error(
        `Invalid source name: ${name}. Valid sources: ${validSourceNames.join(', ')}`
      );
    }

    return name as DataSourceName;
  }
}