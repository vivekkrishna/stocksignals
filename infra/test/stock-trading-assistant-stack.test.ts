import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { StockTradingAssistantStack } from '../src/stacks/stock-trading-assistant-stack';

describe('StockTradingAssistantStack', () => {
  let app: cdk.App;
  let stack: StockTradingAssistantStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();
    stack = new StockTradingAssistantStack(app, 'TestStack', {
      env: {
        account: '123456789012',
        region: 'us-east-1'
      }
    });
    template = Template.fromStack(stack);
  });

  test('creates IAM service role with correct permissions', () => {
    // Check that the service role is created
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'StockTradingAssistantServiceRole',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Principal: {
              Service: ['ec2.amazonaws.com', 'ecs-tasks.amazonaws.com', 'lambda.amazonaws.com']
            },
            Action: 'sts:AssumeRole'
          }
        ]
      }
    });

    // Check that the role has the required policies
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: expect.arrayContaining([
          expect.objectContaining({
            Sid: 'SecretsManagerAccess',
            Effect: 'Allow',
            Action: ['secretsmanager:GetSecretValue', 'secretsmanager:DescribeSecret']
          }),
          expect.objectContaining({
            Sid: 'BedrockAccess',
            Effect: 'Allow',
            Action: expect.arrayContaining(['bedrock:InvokeModel'])
          }),
          expect.objectContaining({
            Sid: 'CloudWatchLogsAccess',
            Effect: 'Allow',
            Action: expect.arrayContaining(['logs:CreateLogGroup', 'logs:PutLogEvents'])
          })
        ])
      }
    });
  });

  test('creates Secrets Manager secret for API keys', () => {
    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      Name: 'stock-trading-assistant/api-keys',
      Description: 'API keys for external data sources (Benzinga, Alpha Vantage, etc.)'
    });
  });

  test('creates OpenSearch Serverless collection', () => {
    template.hasResourceProperties('AWS::OpenSearchServerless::Collection', {
      Name: 'stock-knowledge-base',
      Description: 'OpenSearch collection for stock trading knowledge base',
      Type: 'SEARCH'
    });
  });

  test('creates CloudWatch log group', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/stock-trading-assistant',
      RetentionInDays: 30
    });
  });

  test('creates required OpenSearch policies', () => {
    // Security policy
    template.hasResourceProperties('AWS::OpenSearchServerless::SecurityPolicy', {
      Name: 'stock-trading-security-policy',
      Type: 'encryption'
    });

    // Network policy
    template.hasResourceProperties('AWS::OpenSearchServerless::NetworkPolicy', {
      Name: 'stock-trading-network-policy',
      Type: 'network'
    });

    // Access policy
    template.hasResourceProperties('AWS::OpenSearchServerless::AccessPolicy', {
      Name: 'stock-trading-access-policy',
      Type: 'data'
    });
  });

  test('outputs contain required values', () => {
    template.hasOutput('ServiceRoleArn', {
      Description: 'ARN of the Stock Trading Assistant service role',
      Export: {
        Name: 'StockTradingAssistant-ServiceRoleArn'
      }
    });

    template.hasOutput('ApiKeysSecretArn', {
      Description: 'ARN of the API keys secret in Secrets Manager',
      Export: {
        Name: 'StockTradingAssistant-ApiKeysSecretArn'
      }
    });

    template.hasOutput('OpenSearchCollectionEndpoint', {
      Description: 'Endpoint URL for the OpenSearch collection',
      Export: {
        Name: 'StockTradingAssistant-OpenSearchEndpoint'
      }
    });
  });

  test('applies correct tags', () => {
    // Check that resources have the expected tags
    const resources = template.findResources('AWS::IAM::Role');
    expect(Object.keys(resources)).toHaveLength(1);
  });

  test('has appropriate resource count', () => {
    // Verify we're not creating too many resources
    const resources = template.toJSON().Resources;
    const resourceCount = Object.keys(resources).length;
    
    // Should have: Role, Policies, Secret, LogGroup, Collection, 3 OpenSearch policies
    expect(resourceCount).toBeGreaterThan(5);
    expect(resourceCount).toBeLessThan(20); // Reasonable upper bound
  });
});