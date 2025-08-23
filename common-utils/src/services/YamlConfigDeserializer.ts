/**
 * YAML Configuration Deserializer
 * Directly deserializes common-utils/config/multi-source-streams.yaml to MultiSourceConfig
 */

// Dynamic imports to avoid bundling Node.js modules in browser
import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';

export class YamlConfigDeserializer {
  /**
   * Deserialize YAML file to MultiSourceConfig
   */
  static async deserialize(): Promise<MultiSourceConfig> {
    try {
      // Check if we're in Node.js environment
      if (typeof process === 'undefined' || !process.versions || !process.versions.node) {
        throw new Error('YAML loading only supported in Node.js environment');
      }

      // Dynamic imports to avoid bundling in browser
      const fs = await import('fs');
      const path = await import('path');
      const yaml = await import('js-yaml');

      const yamlPath = path.join(__dirname, '../../config/multi-source-streams.yaml');

      // Check if file exists
      if (!fs.existsSync(yamlPath)) {
        throw new Error(`YAML file not found: ${yamlPath}`);
      }

      // Read and parse YAML
      const fileContents = fs.readFileSync(yamlPath, 'utf8');
      const yamlData = yaml.load(fileContents) as any;

      // Validate structure
      if (!yamlData || !yamlData.streams) {
        throw new Error('Invalid YAML structure: missing streams');
      }

      // Transform to MultiSourceConfig
      const config: MultiSourceConfig = {
        streams: {}
      };

      for (const [symbol, streamData] of Object.entries(yamlData.streams)) {
        const typedStreamData = streamData as any;
        
        if (!typedStreamData.sources || !Array.isArray(typedStreamData.sources)) {
          console.warn(`⚠️ Invalid sources for ${symbol}, skipping`);
          continue;
        }

        config.streams[symbol] = {
          name: typedStreamData.name,
          sector: typedStreamData.sector,
          sources: typedStreamData.sources.map((source: any) => ({
            name: this.mapSourceName(source.name)
          }))
        };
      }

      console.log(`✅ Deserialized YAML config: ${Object.keys(config.streams).length} stocks`);
      return config;

    } catch (error) {
      console.error('❌ Failed to deserialize YAML config:', error);
      throw error;
    }
  }

  /**
   * Map YAML source names to DataSourceName enum
   */
  private static mapSourceName(sourceName: string): DataSourceName {
    const sourceMap: Record<string, DataSourceName> = {
      'benzinga': DataSourceName.BENZINGA,
      'alpha_vantage': DataSourceName.ALPHA_VANTAGE,
      'financial_modeling_prep': DataSourceName.FINANCIAL_MODELING_PREP,
      'seeking_alpha': DataSourceName.SEEKING_ALPHA,
      'reuters': DataSourceName.REUTERS
    };

    const mapped = sourceMap[sourceName];
    if (!mapped) {
      console.warn(`⚠️ Unknown source name: ${sourceName}, using as-is`);
      return sourceName as DataSourceName;
    }

    return mapped;
  }

  /**
   * Get fallback configuration for browser environments
   * This matches the YAML file content exactly
   */
  static getFallbackConfig(): MultiSourceConfig {
    console.log('🌐 Using fallback configuration for browser environment');
    
    // Full configuration that matches the YAML file
    return {
      streams: {
        UNH: {
          name: "UnitedHealth Group",
          sector: "Healthcare",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        MDB: {
          name: "MongoDB",
          sector: "Technology",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        MRVL: {
          name: "Marvell Technology",
          sector: "Semiconductors",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        SNOW: {
          name: "Snowflake",
          sector: "Cloud/Data",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        AAPL: {
          name: "Apple Inc.",
          sector: "Technology",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        TSLA: {
          name: "Tesla Inc.",
          sector: "Automotive",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        },
        NVDA: {
          name: "NVIDIA Corporation",
          sector: "Semiconductors",
          sources: [
            { name: DataSourceName.BENZINGA },
            { name: DataSourceName.ALPHA_VANTAGE }
          ]
        }
      }
    };
  }
}