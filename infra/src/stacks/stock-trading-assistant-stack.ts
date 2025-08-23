import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as opensearch from 'aws-cdk-lib/aws-opensearchserverless';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

export class StockTradingAssistantStack extends cdk.Stack {
  public readonly serviceRole: iam.Role;
  public readonly apiKeysSecret: secretsmanager.Secret;
  public readonly openSearchCollection: opensearch.CfnCollection;
  public readonly logGroup: logs.LogGroup;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Create CloudWatch Log Group
    this.logGroup = this.createLogGroup();

    // Create Secrets Manager secret for API keys
    this.apiKeysSecret = this.createApiKeysSecret();

    // Create IAM service role with comprehensive permissions
    this.serviceRole = this.createServiceRole();

    // Create OpenSearch Serverless collection
    this.openSearchCollection = this.createOpenSearchCollection();

    // Output important resource ARNs
    this.createOutputs();
  }

  private createLogGroup(): logs.LogGroup {
    return new logs.LogGroup(this, 'StockTradingLogGroup', {
      logGroupName: '/aws/stock-trading-assistant',
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // Change to RETAIN for production
    });
  }

  private createApiKeysSecret(): secretsmanager.Secret {
    // Create an empty secret that will be populated manually
    return new secretsmanager.Secret(this, 'ApiKeysSecret', {
      secretName: 'stock-trading-assistant/api-keys',
      description: 'API keys for external data sources (Benzinga, Alpha Vantage, etc.) - Populate manually',
      secretStringValue: cdk.SecretValue.unsafePlainText(JSON.stringify({
        benzinga: 'REPLACE_WITH_YOUR_BENZINGA_API_KEY',
        alpha_vantage: 'REPLACE_WITH_YOUR_ALPHA_VANTAGE_API_KEY',
        financial_modeling_prep: 'REPLACE_WITH_YOUR_FMP_API_KEY',
        seeking_alpha: 'REPLACE_WITH_YOUR_SEEKING_ALPHA_API_KEY',
        reuters: 'REPLACE_WITH_YOUR_REUTERS_API_KEY'
      }, null, 2)),
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Always retain secrets in production
    });
  }

  private createServiceRole(): iam.Role {
    const role = new iam.Role(this, 'StockTradingServiceRole', {
      roleName: 'StockTradingAssistantServiceRole',
      assumedBy: new iam.CompositePrincipal(
        new iam.ServicePrincipal('ec2.amazonaws.com'),
        new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
        new iam.ServicePrincipal('lambda.amazonaws.com')
      ),
      description: 'Service role for Stock Trading Assistant with access to required AWS services',
      maxSessionDuration: cdk.Duration.hours(12),
    });

    // Secrets Manager permissions
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'SecretsManagerAccess',
      effect: iam.Effect.ALLOW,
      actions: [
        'secretsmanager:GetSecretValue',
        'secretsmanager:DescribeSecret'
      ],
      resources: [
        this.apiKeysSecret.secretArn
      ]
    }));

    // OpenSearch permissions
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'OpenSearchAccess',
      effect: iam.Effect.ALLOW,
      actions: [
        'aoss:APIAccessAll', // OpenSearch Serverless
        'es:ESHttpGet',
        'es:ESHttpPost',
        'es:ESHttpPut',
        'es:ESHttpDelete',
        'es:ESHttpHead',
        'es:Describe*',
        'es:List*'
      ],
      resources: [
        `arn:aws:aoss:${this.region}:${this.account}:collection/*`,
        `arn:aws:es:${this.region}:${this.account}:domain/stock-trading-*/*`
      ]
    }));

    // Bedrock permissions
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'BedrockAccess',
      effect: iam.Effect.ALLOW,
      actions: [
        'bedrock:InvokeModel',
        'bedrock:InvokeModelWithResponseStream',
        'bedrock:GetFoundationModel',
        'bedrock:ListFoundationModels'
      ],
      resources: [
        `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0`,
        `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-3-haiku-20240307-v1:0`,
        `arn:aws:bedrock:${this.region}::foundation-model/amazon.titan-embed-text-v1`
      ]
    }));

    // CloudWatch Logs permissions
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'CloudWatchLogsAccess',
      effect: iam.Effect.ALLOW,
      actions: [
        'logs:CreateLogGroup',
        'logs:CreateLogStream',
        'logs:PutLogEvents',
        'logs:DescribeLogGroups',
        'logs:DescribeLogStreams'
      ],
      resources: [
        this.logGroup.logGroupArn,
        `${this.logGroup.logGroupArn}:*`
      ]
    }));

    // CloudWatch Metrics permissions
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'CloudWatchMetricsAccess',
      effect: iam.Effect.ALLOW,
      actions: [
        'cloudwatch:PutMetricData',
        'cloudwatch:GetMetricStatistics',
        'cloudwatch:ListMetrics'
      ],
      resources: ['*'],
      conditions: {
        StringEquals: {
          'cloudwatch:namespace': 'StockTradingAssistant'
        }
      }
    }));

    // S3 permissions for potential data storage
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'S3Access',
      effect: iam.Effect.ALLOW,
      actions: [
        's3:GetObject',
        's3:PutObject',
        's3:DeleteObject',
        's3:ListBucket'
      ],
      resources: [
        `arn:aws:s3:::stock-trading-assistant-*`,
        `arn:aws:s3:::stock-trading-assistant-*/*`
      ]
    }));

    // Systems Manager Parameter Store (for additional configuration)
    role.addToPolicy(new iam.PolicyStatement({
      sid: 'SSMParameterAccess',
      effect: iam.Effect.ALLOW,
      actions: [
        'ssm:GetParameter',
        'ssm:GetParameters',
        'ssm:GetParametersByPath'
      ],
      resources: [
        `arn:aws:ssm:${this.region}:${this.account}:parameter/stock-trading-assistant/*`
      ]
    }));

    return role;
  }

  private createOpenSearchCollection(): opensearch.CfnCollection {
    // Create security policy for the collection
    const securityPolicy = new opensearch.CfnSecurityPolicy(this, 'OpenSearchSecurityPolicy', {
      name: 'stock-trading-security-policy',
      type: 'encryption',
      policy: JSON.stringify({
        Rules: [
          {
            ResourceType: 'collection',
            Resource: ['collection/stock-knowledge-*']
          }
        ],
        AWSOwnedKey: true
      })
    });

    // Create network policy
    const networkPolicy = new opensearch.CfnNetworkPolicy(this, 'OpenSearchNetworkPolicy', {
      name: 'stock-trading-network-policy',
      type: 'network',
      policy: JSON.stringify([
        {
          Rules: [
            {
              ResourceType: 'collection',
              Resource: ['collection/stock-knowledge-*']
            }
          ],
          AllowFromPublic: true
        }
      ])
    });

    // Create access policy
    const accessPolicy = new opensearch.CfnAccessPolicy(this, 'OpenSearchAccessPolicy', {
      name: 'stock-trading-access-policy',
      type: 'data',
      policy: JSON.stringify([
        {
          Rules: [
            {
              ResourceType: 'collection',
              Resource: ['collection/stock-knowledge-*'],
              Permission: [
                'aoss:CreateCollectionItems',
                'aoss:DeleteCollectionItems',
                'aoss:UpdateCollectionItems',
                'aoss:DescribeCollectionItems'
              ]
            },
            {
              ResourceType: 'index',
              Resource: ['index/stock-knowledge-*/*'],
              Permission: [
                'aoss:CreateIndex',
                'aoss:DeleteIndex',
                'aoss:UpdateIndex',
                'aoss:DescribeIndex',
                'aoss:ReadDocument',
                'aoss:WriteDocument'
              ]
            }
          ],
          Principal: [
            this.serviceRole.roleArn
          ]
        }
      ])
    });

    // Create the OpenSearch Serverless collection
    const collection = new opensearch.CfnCollection(this, 'StockKnowledgeCollection', {
      name: 'stock-knowledge-base',
      description: 'OpenSearch collection for stock trading knowledge base',
      type: 'SEARCH',
      standbyReplicas: 'DISABLED', // Enable for production
    });

    // Add dependencies
    collection.addDependency(securityPolicy);
    collection.addDependency(networkPolicy);
    collection.addDependency(accessPolicy);

    return collection;
  }

  private createOutputs(): void {
    new cdk.CfnOutput(this, 'ServiceRoleArn', {
      value: this.serviceRole.roleArn,
      description: 'ARN of the Stock Trading Assistant service role',
      exportName: 'StockTradingAssistant-ServiceRoleArn'
    });

    new cdk.CfnOutput(this, 'ApiKeysSecretArn', {
      value: this.apiKeysSecret.secretArn,
      description: 'ARN of the API keys secret in Secrets Manager',
      exportName: 'StockTradingAssistant-ApiKeysSecretArn'
    });

    new cdk.CfnOutput(this, 'OpenSearchCollectionEndpoint', {
      value: this.openSearchCollection.attrCollectionEndpoint,
      description: 'Endpoint URL for the OpenSearch collection',
      exportName: 'StockTradingAssistant-OpenSearchEndpoint'
    });

    new cdk.CfnOutput(this, 'LogGroupName', {
      value: this.logGroup.logGroupName,
      description: 'CloudWatch Log Group name',
      exportName: 'StockTradingAssistant-LogGroupName'
    });

    new cdk.CfnOutput(this, 'LogGroupArn', {
      value: this.logGroup.logGroupArn,
      description: 'CloudWatch Log Group ARN',
      exportName: 'StockTradingAssistant-LogGroupArn'
    });
  }
}