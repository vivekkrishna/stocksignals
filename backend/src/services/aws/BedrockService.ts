import { injectable, inject } from 'inversify';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { CredentialsProvider } from './CredentialsProvider';
import { TYPES } from '../../di/types';

/**
 * Service for interacting with AWS Bedrock for AI/ML operations
 */
@injectable()
export class BedrockService {
  private bedrockClient: BedrockRuntimeClient;

  constructor(
    @inject(TYPES.CredentialsProvider) private credentialsProvider: CredentialsProvider
  ) {
    this.bedrockClient = new BedrockRuntimeClient({
      region: this.credentialsProvider.getRegion(),
      credentials: this.credentialsProvider.getCredentialsProvider()
    });
  }

  /**
   * Analyze stock signal using Claude model
   */
  async analyzeStockSignal(signalData: any, context?: string): Promise<string> {
    try {
      console.log('🤖 Analyzing stock signal with Bedrock Claude');
      
      const prompt = this.buildSignalAnalysisPrompt(signalData, context);
      const response = await this.invokeClaudeModel(prompt);
      
      console.log('✅ Stock signal analysis completed');
      return response;
    } catch (error) {
      console.error('❌ Failed to analyze stock signal:', error);
      throw error;
    }
  }

  /**
   * Generate stock research summary
   */
  async generateResearchSummary(stockSymbol: string, data: any[]): Promise<string> {
    try {
      console.log(`📊 Generating research summary for ${stockSymbol}`);
      
      const prompt = this.buildResearchSummaryPrompt(stockSymbol, data);
      const response = await this.invokeClaudeModel(prompt);
      
      console.log(`✅ Research summary generated for ${stockSymbol}`);
      return response;
    } catch (error) {
      console.error(`❌ Failed to generate research summary for ${stockSymbol}:`, error);
      throw error;
    }
  }

  /**
   * Extract key insights from news articles
   */
  async extractNewsInsights(articles: any[]): Promise<string[]> {
    try {
      console.log(`📰 Extracting insights from ${articles.length} news articles`);
      
      const prompt = this.buildNewsInsightsPrompt(articles);
      const response = await this.invokeClaudeModel(prompt);
      
      // Parse response into array of insights
      const insights = response.split('\n').filter(line => line.trim().length > 0);
      
      console.log(`✅ Extracted ${insights.length} insights from news articles`);
      return insights;
    } catch (error) {
      console.error('❌ Failed to extract news insights:', error);
      throw error;
    }
  }

  /**
   * Generate trading recommendation based on signals
   */
  async generateTradingRecommendation(stockSymbol: string, signals: any[]): Promise<{
    recommendation: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reasoning: string;
  }> {
    try {
      console.log(`💡 Generating trading recommendation for ${stockSymbol}`);
      
      const prompt = this.buildTradingRecommendationPrompt(stockSymbol, signals);
      const response = await this.invokeClaudeModel(prompt);
      
      // Parse structured response
      const recommendation = this.parseTradingRecommendation(response);
      
      console.log(`✅ Trading recommendation generated for ${stockSymbol}: ${recommendation.recommendation}`);
      return recommendation;
    } catch (error) {
      console.error(`❌ Failed to generate trading recommendation for ${stockSymbol}:`, error);
      throw error;
    }
  }

  /**
   * Invoke Claude model with prompt
   */
  private async invokeClaudeModel(prompt: string): Promise<string> {
    const modelId = 'anthropic.claude-3-sonnet-20240229-v1:0';
    
    const requestBody = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 4000,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    };

    const command = new InvokeModelCommand({
      modelId,
      body: JSON.stringify(requestBody),
      contentType: 'application/json',
      accept: 'application/json'
    });

    const response = await this.bedrockClient.send(command);
    
    if (!response.body) {
      throw new Error('Empty response from Bedrock');
    }

    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.content[0].text;
  }

  /**
   * Build prompt for stock signal analysis
   */
  private buildSignalAnalysisPrompt(signalData: any, context?: string): string {
    return `
Analyze the following stock signal data and provide insights:

Signal Data:
${JSON.stringify(signalData, null, 2)}

${context ? `Additional Context:\n${context}` : ''}

Please provide:
1. Key insights from the signal
2. Potential market implications
3. Risk factors to consider
4. Confidence level in the signal

Keep the analysis concise and actionable.
    `.trim();
  }

  /**
   * Build prompt for research summary
   */
  private buildResearchSummaryPrompt(stockSymbol: string, data: any[]): string {
    return `
Generate a comprehensive research summary for stock symbol: ${stockSymbol}

Data Sources:
${JSON.stringify(data, null, 2)}

Please provide:
1. Executive summary
2. Key financial metrics
3. Recent developments
4. Market sentiment
5. Risk assessment

Format the response in a clear, structured manner.
    `.trim();
  }

  /**
   * Build prompt for news insights extraction
   */
  private buildNewsInsightsPrompt(articles: any[]): string {
    return `
Extract key insights from the following news articles:

Articles:
${JSON.stringify(articles, null, 2)}

Please provide:
- One insight per line
- Focus on market-moving information
- Include sentiment indicators
- Highlight any unusual patterns

Format each insight as a single, clear sentence.
    `.trim();
  }

  /**
   * Build prompt for trading recommendation
   */
  private buildTradingRecommendationPrompt(stockSymbol: string, signals: any[]): string {
    return `
Generate a trading recommendation for ${stockSymbol} based on the following signals:

Signals:
${JSON.stringify(signals, null, 2)}

Please provide a structured response in the following format:
RECOMMENDATION: [BUY/SELL/HOLD]
CONFIDENCE: [0-100]
REASONING: [Detailed explanation]

Consider:
- Signal strength and consistency
- Market conditions
- Risk factors
- Time horizon
    `.trim();
  }

  /**
   * Parse trading recommendation from Claude response
   */
  private parseTradingRecommendation(response: string): {
    recommendation: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    reasoning: string;
  } {
    const lines = response.split('\n');
    let recommendation: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
    let confidence = 50;
    let reasoning = 'No specific reasoning provided';

    for (const line of lines) {
      if (line.startsWith('RECOMMENDATION:')) {
        const rec = line.split(':')[1].trim().toUpperCase();
        if (rec === 'BUY' || rec === 'SELL' || rec === 'HOLD') {
          recommendation = rec as 'BUY' | 'SELL' | 'HOLD';
        }
      } else if (line.startsWith('CONFIDENCE:')) {
        const conf = parseInt(line.split(':')[1].trim());
        if (!isNaN(conf) && conf >= 0 && conf <= 100) {
          confidence = conf;
        }
      } else if (line.startsWith('REASONING:')) {
        reasoning = line.split(':').slice(1).join(':').trim();
      }
    }

    return { recommendation, confidence, reasoning };
  }
}