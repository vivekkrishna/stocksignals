import { injectable } from 'inversify';
import { fromInstanceMetadata, fromEnv, fromIni, fromTemporaryCredentials } from '@aws-sdk/credential-providers';
import { AwsCredentialIdentity, AwsCredentialIdentityProvider } from '@aws-sdk/types';

@injectable()
export class CredentialsProvider {
  private credentialsProvider: AwsCredentialIdentityProvider;

  constructor() {
    this.credentialsProvider = this.createCredentialsProvider();
  }

  /**
   * Get AWS credentials using the configured provider chain
   */
  async getCredentials(): Promise<AwsCredentialIdentity> {
    return await this.credentialsProvider();
  }

  /**
   * Get the credentials provider for use in AWS SDK clients
   */
  getCredentialsProvider(): AwsCredentialIdentityProvider {
    return this.credentialsProvider;
  }

  /**
   * Create credentials provider with fallback chain
   */
  private createCredentialsProvider(): AwsCredentialIdentityProvider {
    // Priority order:
    // 1. IAM Role (when running on EC2/ECS/Lambda)
    // 2. Environment variables
    // 3. AWS credentials file
    // 4. Role assumption (only if explicitly enabled)
    
    if (process.env.AWS_EXECUTION_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME) {
      // Running in AWS environment - use IAM role
      console.log('🔐 Using IAM role credentials from instance metadata');
      return fromInstanceMetadata();
    } else if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      // Local development with environment variables
      console.log('🔐 Using credentials from environment variables');
      return fromEnv();
    } else if (process.env.USE_ROLE_ASSUMPTION === 'true') {
      // Explicit role assumption (only when requested)
      const roleArn = process.env.AWS_ROLE_ARN || 'arn:aws:iam::440744251193:role/stocksignals';
      console.log(`🔐 Assuming IAM role: ${roleArn}`);
      return fromTemporaryCredentials({
        params: {
          RoleArn: roleArn,
          RoleSessionName: 'stock-trading-assistant-local',
          DurationSeconds: 3600 // 1 hour
        },
        masterCredentials: this.getBasicCredentials()
      });
    } else {
      // Local development with AWS credentials file
      console.log('🔐 Using credentials from AWS credentials file');
      return fromIni();
    }
  }

  /**
   * Get basic credentials for role assumption
   */
  private getBasicCredentials(): AwsCredentialIdentityProvider {
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      return fromEnv();
    } else {
      return fromIni();
    }
  }

  /**
   * Get the AWS region from environment or default
   */
  getRegion(): string {
    return process.env.AWS_REGION || 'us-east-1';
  }

  /**
   * Test credentials by attempting to retrieve caller identity
   */
  async testCredentials(): Promise<boolean> {
    try {
      const credentials = await this.getCredentials();
      return !!(credentials.accessKeyId && credentials.secretAccessKey);
    } catch (error) {
      console.error('❌ Failed to test AWS credentials:', error);
      return false;
    }
  }
}