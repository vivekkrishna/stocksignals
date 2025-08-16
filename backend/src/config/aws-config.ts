/**
 * AWS Configuration for Stock Trading Assistant
 * Configures OpenSearch, Bedrock, and other AWS services
 */

export interface AWSConfig {
  region: string;
  openSearch: {
    endpoint: string;
    indexPrefix: string;
    maxRetries: number;
  };
  bedrock: {
    modelId: string;
    maxTokens: number;
    temperature: number;
  };
  credentials: {
    accessKeyId?: string;
    secretAccessKey?: string;
    sessionToken?: string;
  };
}

export const DEFAULT_AWS_CONFIG: AWSConfig = {
  region: process.env.AWS_REGION || 'us-east-1',
  openSearch: {
    endpoint: process.env.OPENSEARCH_ENDPOINT || 'https://localhost:9200',
    indexPrefix: 'stock-knowledge',
    maxRetries: 3
  },
  bedrock: {
    modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
    maxTokens: parseInt(process.env.BEDROCK_MAX_TOKENS || '4000'),
    temperature: parseFloat(process.env.BEDROCK_TEMPERATURE || '0.1')
  },
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN
  }
};

/**
 * OpenSearch index mapping for stock knowledge
 */
export const STOCK_KNOWLEDGE_INDEX_MAPPING = {
  mappings: {
    properties: {
      symbol: { type: 'keyword' },
      timestamp: { type: 'date' },
      source: { type: 'keyword' },
      type: { type: 'keyword' },
      content: { 
        type: 'text',
        analyzer: 'standard'
      },
      content_vector: {
        type: 'dense_vector',
        dims: 1536 // For OpenAI embeddings
      },
      sentiment: { type: 'float' },
      confidence: { type: 'float' },
      entities: { type: 'keyword' },
      keywords: { type: 'keyword' },
      category: { type: 'keyword' },
      processed_at: { type: 'date' },
      content_hash: { type: 'keyword' }
    }
  },
  settings: {
    number_of_shards: 1,
    number_of_replicas: 1,
    'index.knn': true
  }
};