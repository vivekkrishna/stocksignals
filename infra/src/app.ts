#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { StockTradingAssistantStack } from './stacks/stock-trading-assistant-stack';

const app = new cdk.App();

// Get environment configuration
const account = process.env.CDK_DEFAULT_ACCOUNT || process.env.AWS_ACCOUNT_ID;
const region = process.env.CDK_DEFAULT_REGION || process.env.AWS_REGION || 'us-east-1';

if (!account) {
  throw new Error('AWS account ID must be specified via CDK_DEFAULT_ACCOUNT or AWS_ACCOUNT_ID environment variable');
}

// Environment configuration
const env = {
  account,
  region,
};

// Stack configuration
const stackProps = {
  env,
  description: 'Stock Trading Assistant - AI-powered trading signals with multi-source data ingestion',
  tags: {
    Project: 'StockTradingAssistant',
    Environment: process.env.ENVIRONMENT || 'development',
    Owner: 'StockTradingTeam',
    CostCenter: 'Engineering'
  }
};

// Create the main stack
new StockTradingAssistantStack(app, 'StockTradingAssistantStack', stackProps);

// Add stack-level tags
cdk.Tags.of(app).add('Project', 'StockTradingAssistant');
cdk.Tags.of(app).add('ManagedBy', 'CDK');