/**
 * YAML Configuration Deserializer
 * Directly deserializes common-utils/config/multi-source-streams.yaml to MultiSourceConfig
 */
import { MultiSourceConfig } from '../interfaces/MultiSourceConfig';
export declare class YamlConfigDeserializer {
    /**
     * Deserialize YAML file to MultiSourceConfig
     */
    static deserialize(): Promise<MultiSourceConfig>;
    /**
     * Map YAML source names to DataSourceName enum
     */
    private static mapSourceName;
    /**
     * Get fallback configuration for browser environments
     * This matches the YAML file content exactly
     */
    static getFallbackConfig(): MultiSourceConfig;
}
//# sourceMappingURL=YamlConfigDeserializer.d.ts.map