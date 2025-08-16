import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';

/**
 * Configuration options for HTTP client
 */
export interface HttpClientConfig {
  /** Base URL for all requests */
  baseURL?: string;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Maximum number of retry attempts */
  maxRetries?: number;
  /** Base delay between retries in milliseconds */
  retryDelay?: number;
  /** Rate limit: maximum requests per second */
  rateLimit?: number;
  /** Default headers to include with all requests */
  defaultHeaders?: Record<string, string>;
}

/**
 * Retry configuration for failed requests
 */
export interface RetryConfig {
  /** Maximum number of retry attempts */
  maxRetries: number;
  /** Base delay between retries in milliseconds */
  baseDelay: number;
  /** Maximum delay between retries in milliseconds */
  maxDelay: number;
  /** Multiplier for exponential backoff */
  backoffMultiplier: number;
  /** HTTP status codes that should trigger a retry */
  retryableStatusCodes: number[];
}

/**
 * Rate limiter to control request frequency
 */
class RateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per millisecond

  constructor(requestsPerSecond: number) {
    this.maxTokens = requestsPerSecond;
    this.tokens = requestsPerSecond;
    this.refillRate = requestsPerSecond / 1000; // convert to per millisecond
    this.lastRefill = Date.now();
  }

  /**
   * Wait for a token to become available
   */
  async waitForToken(): Promise<void> {
    this.refillTokens();

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }

    // Calculate wait time for next token
    const waitTime = Math.ceil(1 / this.refillRate);
    await new Promise(resolve => setTimeout(resolve, waitTime));
    return this.waitForToken();
  }

  private refillTokens(): void {
    const now = Date.now();
    const timePassed = now - this.lastRefill;
    const tokensToAdd = timePassed * this.refillRate;

    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }
}

/**
 * HTTP client with retry logic, rate limiting, and connection management
 */
export class HttpClient {
  private axiosInstance: AxiosInstance;
  private rateLimiter?: RateLimiter;
  private retryConfig: RetryConfig;

  constructor(config: HttpClientConfig = {}) {
    const {
      baseURL,
      timeout = 10000,
      maxRetries = 3,
      retryDelay = 1000,
      rateLimit,
      defaultHeaders = {}
    } = config;

    // Initialize axios instance
    const axiosConfig: any = {
      timeout,
      headers: {
        'Content-Type': 'application/json',
        ...defaultHeaders
      }
    };

    if (baseURL) {
      axiosConfig.baseURL = baseURL;
    }

    this.axiosInstance = axios.create(axiosConfig);

    // Initialize rate limiter if specified
    if (rateLimit && rateLimit > 0) {
      this.rateLimiter = new RateLimiter(rateLimit);
    }

    // Initialize retry configuration
    this.retryConfig = {
      maxRetries,
      baseDelay: retryDelay,
      maxDelay: 30000, // 30 seconds max delay
      backoffMultiplier: 2,
      retryableStatusCodes: [408, 429, 500, 502, 503, 504]
    };
  }

  /**
   * Make a GET request with retry logic and rate limiting
   */
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.executeWithRetry(() => this.axiosInstance.get<T>(url, config));
  }

  /**
   * Make a POST request with retry logic and rate limiting
   */
  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.executeWithRetry(() => this.axiosInstance.post<T>(url, data, config));
  }

  /**
   * Make a PUT request with retry logic and rate limiting
   */
  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.executeWithRetry(() => this.axiosInstance.put<T>(url, data, config));
  }

  /**
   * Make a DELETE request with retry logic and rate limiting
   */
  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.executeWithRetry(() => this.axiosInstance.delete<T>(url, config));
  }

  /**
   * Execute a request with retry logic and rate limiting
   */
  private async executeWithRetry<T>(
    requestFn: () => Promise<AxiosResponse<T>>
  ): Promise<AxiosResponse<T>> {
    let lastError: Error;

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        // Apply rate limiting
        if (this.rateLimiter) {
          await this.rateLimiter.waitForToken();
        }

        // Execute the request
        return await requestFn();
      } catch (error) {
        lastError = error as Error;

        // Don't retry on the last attempt
        if (attempt === this.retryConfig.maxRetries) {
          break;
        }

        // Check if error is retryable
        if (!this.isRetryableError(error)) {
          break;
        }

        // Calculate delay with exponential backoff
        const delay = Math.min(
          this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffMultiplier, attempt),
          this.retryConfig.maxDelay
        );

        // Add jitter to prevent thundering herd
        const jitteredDelay = delay + Math.random() * 1000;

        await new Promise(resolve => setTimeout(resolve, jitteredDelay));
      }
    }

    throw lastError!;
  }

  /**
   * Check if an error is retryable
   */
  private isRetryableError(error: any): boolean {
    // Network errors are retryable
    if (error.code === 'ECONNRESET' || error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return true;
    }

    // Timeout errors are retryable
    if (error.code === 'ECONNABORTED') {
      return true;
    }

    // Check HTTP status codes
    if (error.response && error.response.status) {
      return this.retryConfig.retryableStatusCodes.includes(error.response.status);
    }

    return false;
  }

  /**
   * Update the retry configuration
   */
  updateRetryConfig(config: Partial<RetryConfig>): void {
    this.retryConfig = { ...this.retryConfig, ...config };
  }

  /**
   * Get the underlying axios instance for advanced usage
   */
  getAxiosInstance(): AxiosInstance {
    return this.axiosInstance;
  }
}