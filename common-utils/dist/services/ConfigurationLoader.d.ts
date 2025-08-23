/**
 * Configuration loader service with environment detection
 */
import { IConfigurationLoader, IEnvironmentDetector } from '../di/interfaces';
import { MultiSourceConfig } from '../interfaces/MultiSourceConfig';
export declare class ConfigurationLoader implements IConfigurationLoader {
    private envDetector;
    constructor(envDetector: IEnvironmentDetector);
    /**
     * Load configuration from the appropriate source
     */
    loadConfig(): Promise<MultiSourceConfig>;
    /**
     * Check if configuration can be reloaded dynamically
     */
    canReload(): boolean;
    /**
     * Load configuration for browser environment (embedded)
     */
    private loadBrowserConfig;
    /**
     * Load configuration for Node.js environment (from YAML)
     */
    private loadNodeConfig;
}
//# sourceMappingURL=ConfigurationLoader.d.ts.map