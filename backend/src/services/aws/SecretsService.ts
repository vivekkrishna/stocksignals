import { injectable, inject } from 'inversify';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { DataSourceName } from '@stock-trading-assistant/common-utils';
import { CredentialsProvider } from './CredentialsProvider';
import { TYPES } from '../../di/types';

/**
 * Service for retrieving API keys and configuration from AWS Secrets Manager
 */
@injectable()
export class SecretsService {
  private secretsClient: SecretsManagerClient;
  private cachedApiKeys: Record<DataSourceName, string> | null = null;
  private cacheExpiry: Date | null = null;
  private readonly CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes

  constructor(
    @inject(TYPES.CredentialsProvider) private credentialsProvider: CredentialsProvider
  ) {
    this.secretsClient = new SecretsManagerClient({
      region: this.credentialsProvider.getRegion(),
      credentials: this.credentialsProvider.getCredentialsProvider()
    });
  }

  /**
   * Get API keys from Secrets Manager with caching
   */
  async getApiKeys(): Promise<Record<DataSourceName, string>> {
    // Return cached keys if still valid
    if (this.cachedApiKeys && this.cacheExpiry && new Date() < this.cacheExpiry) {
      return this.cachedApiKeys;
    }

    try {
      const secretName = process.env.SECRET_NAME || 'stockdataapikeys';

      console.log(`🔐 Retrieving API keys from Secrets Manager: ${secretName}`);

      const command = new GetSecretValueCommand({
        SecretId: secretName
      });

      const response = await this.secretsClient.send(command);

      if (!response.SecretString) {
        throw new Error('Secret value is empty');
      }

      const secretData = JSON.parse(response.SecretString);

      // Validate the secret structure
      this.validateSecretStructure(secretData);

      // Cache the keys
      this.cachedApiKeys = {
        [DataSourceName.BENZINGA]: secretData.benzinga || '',
        [DataSourceName.ALPHA_VANTAGE]: secretData.alpha_vantage || '',
        [DataSourceName.FINANCIAL_MODELING_PREP]: secretData.financial_modeling_prep || '',
        [DataSourceName.SEEKING_ALPHA]: secretData.seeking_alpha || '',
        [DataSourceName.REUTERS]: secretData.reuters || ''
      };

      this.cacheExpiry = new Date(Date.now() + this.CACHE_DURATION_MS);

      console.log('✅ API keys retrieved and cached successfully');
      console.log(`📊 Keys status: ${this.getKeysStatus()}`);

      return this.cachedApiKeys;

    } catch (error) {
      console.error('❌ Failed to retrieve API keys from Secrets Manager:', error);

      // Fallback to environment variables
      console.warn('⚠️ Falling back to environment variables');
      return this.getApiKeysFromEnvironment();
    }
  }

  /**
   * Get API key for a specific data source
   */
  async getApiKey(source: DataSourceName): Promise<string> {
    const apiKeys = await this.getApiKeys();
    return apiKeys[source] || '';
  }

  /**
   * Check if API key is available for a data source
   */
  async hasApiKey(source: DataSourceName): Promise<boolean> {
    const apiKey = await this.getApiKey(source);
    return apiKey.length > 0;
  }

  /**
   * Get API keys status (without exposing actual keys)
   */
  async getApiKeysStatus(): Promise<Record<DataSourceName, { hasKey: boolean; keyLength: number }>> {
    const apiKeys = await this.getApiKeys();
    const status: Record<DataSourceName, { hasKey: boolean; keyLength: number }> = {} as any;

    for (const [source, key] of Object.entries(apiKeys)) {
      status[source as DataSourceName] = {
        hasKey: key.length > 0,
        keyLength: key.length
      };
    }

    return status;
  }

  /**
   * Clear cached API keys (force refresh on next request)
   */
  clearCache(): void {
    this.cachedApiKeys = null;
    this.cacheExpiry = null;
    console.log('🧹 API keys cache cleared');
  }

  /**
   * Validate secret structure - only validate that it's a valid JSON object
   * Don't require all keys to be present, as we may only have some API keys
   */
  private validateSecretStructure(secretData: any): void {
    if (!secretData || typeof secretData !== 'object') {
      throw new Error('Secret data must be a valid JSON object');
    }
    
    // Log which keys are available
    const availableKeys = Object.keys(secretData);
    console.log(`📋 Available API keys in secret: ${availableKeys.join(', ')}`);
  }

  /**
   * Fallback to environment variables if Secrets Manager fails
   */
  private getApiKeysFromEnvironment(): Record<DataSourceName, string> {
    console.log('🔄 Using environment variables as fallback');

    return {
      [DataSourceName.BENZINGA]: process.env.BENZINGA_API_KEY || '',
      [DataSourceName.ALPHA_VANTAGE]: process.env.ALPHA_VANTAGE_API_KEY || '',
      [DataSourceName.FINANCIAL_MODELING_PREP]: process.env.FINANCIAL_MODELING_PREP_API_KEY || '',
      [DataSourceName.SEEKING_ALPHA]: process.env.SEEKING_ALPHA_API_KEY || '',
      [DataSourceName.REUTERS]: process.env.REUTERS_API_KEY || ''
    };
  }

  /**
   * Get summary of which keys are available
   */
  private getKeysStatus(): string {
    if (!this.cachedApiKeys) return 'No keys loaded';

    const available = Object.entries(this.cachedApiKeys)
      .filter(([_, key]) => key.length > 0)
      .map(([source, _]) => source);

    return `${available.length}/5 keys available (${available.join(', ')})`;
  }
}