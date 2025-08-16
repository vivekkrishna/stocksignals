import { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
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
 * HTTP client with retry logic, rate limiting, and connection management
 */
export declare class HttpClient {
    private axiosInstance;
    private rateLimiter?;
    private retryConfig;
    constructor(config?: HttpClientConfig);
    /**
     * Make a GET request with retry logic and rate limiting
     */
    get<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
    /**
     * Make a POST request with retry logic and rate limiting
     */
    post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
    /**
     * Make a PUT request with retry logic and rate limiting
     */
    put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
    /**
     * Make a DELETE request with retry logic and rate limiting
     */
    delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
    /**
     * Execute a request with retry logic and rate limiting
     */
    private executeWithRetry;
    /**
     * Check if an error is retryable
     */
    private isRetryableError;
    /**
     * Update the retry configuration
     */
    updateRetryConfig(config: Partial<RetryConfig>): void;
    /**
     * Get the underlying axios instance for advanced usage
     */
    getAxiosInstance(): AxiosInstance;
}
//# sourceMappingURL=HttpClient.d.ts.map