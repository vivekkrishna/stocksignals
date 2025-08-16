"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpClient = void 0;
const axios_1 = __importDefault(require("axios"));
/**
 * Rate limiter to control request frequency
 */
class RateLimiter {
    constructor(requestsPerSecond) {
        this.maxTokens = requestsPerSecond;
        this.tokens = requestsPerSecond;
        this.refillRate = requestsPerSecond / 1000; // convert to per millisecond
        this.lastRefill = Date.now();
    }
    /**
     * Wait for a token to become available
     */
    async waitForToken() {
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
    refillTokens() {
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
class HttpClient {
    constructor(config = {}) {
        const { baseURL, timeout = 10000, maxRetries = 3, retryDelay = 1000, rateLimit, defaultHeaders = {} } = config;
        // Initialize axios instance
        const axiosConfig = {
            timeout,
            headers: {
                'Content-Type': 'application/json',
                ...defaultHeaders
            }
        };
        if (baseURL) {
            axiosConfig.baseURL = baseURL;
        }
        this.axiosInstance = axios_1.default.create(axiosConfig);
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
    async get(url, config) {
        return this.executeWithRetry(() => this.axiosInstance.get(url, config));
    }
    /**
     * Make a POST request with retry logic and rate limiting
     */
    async post(url, data, config) {
        return this.executeWithRetry(() => this.axiosInstance.post(url, data, config));
    }
    /**
     * Make a PUT request with retry logic and rate limiting
     */
    async put(url, data, config) {
        return this.executeWithRetry(() => this.axiosInstance.put(url, data, config));
    }
    /**
     * Make a DELETE request with retry logic and rate limiting
     */
    async delete(url, config) {
        return this.executeWithRetry(() => this.axiosInstance.delete(url, config));
    }
    /**
     * Execute a request with retry logic and rate limiting
     */
    async executeWithRetry(requestFn) {
        let lastError;
        for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
            try {
                // Apply rate limiting
                if (this.rateLimiter) {
                    await this.rateLimiter.waitForToken();
                }
                // Execute the request
                return await requestFn();
            }
            catch (error) {
                lastError = error;
                // Don't retry on the last attempt
                if (attempt === this.retryConfig.maxRetries) {
                    break;
                }
                // Check if error is retryable
                if (!this.isRetryableError(error)) {
                    break;
                }
                // Calculate delay with exponential backoff
                const delay = Math.min(this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffMultiplier, attempt), this.retryConfig.maxDelay);
                // Add jitter to prevent thundering herd
                const jitteredDelay = delay + Math.random() * 1000;
                await new Promise(resolve => setTimeout(resolve, jitteredDelay));
            }
        }
        throw lastError;
    }
    /**
     * Check if an error is retryable
     */
    isRetryableError(error) {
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
    updateRetryConfig(config) {
        this.retryConfig = { ...this.retryConfig, ...config };
    }
    /**
     * Get the underlying axios instance for advanced usage
     */
    getAxiosInstance() {
        return this.axiosInstance;
    }
}
exports.HttpClient = HttpClient;
//# sourceMappingURL=HttpClient.js.map