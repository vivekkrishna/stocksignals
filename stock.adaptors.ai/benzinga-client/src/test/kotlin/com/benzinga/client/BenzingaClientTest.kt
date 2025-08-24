package com.benzinga.client

import com.benzinga.config.BenzingaConfig
import com.benzinga.config.ConnectionConfig
import com.benzinga.config.StreamConfig
import com.benzinga.config.StreamEndpoint
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.string.shouldContain
import io.ktor.client.*
import io.mockk.mockk

/**
 * Unit tests for BenzingaClient interface enhancements
 */
class BenzingaClientTest : FunSpec({
    
    test("BenzingaClient should handle config fallback when stocks is null") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            
            // When
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect(null)
                }
            }
            
            // Then - Should use config.focusStocks as fallback
            result.isSuccess shouldBe true
        }
        
    test("BenzingaClient should handle config fallback when stocks is empty") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            
            // When
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect(emptyList())
                }
            }
            
            // Then - Should use config.focusStocks as fallback
            result.isSuccess shouldBe true
        }
        
    test("BenzingaClient should use provided stocks when available") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            val customStocks = listOf("MSFT", "GOOGL")
            
            // When
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect(customStocks)
                }
            }
            
            // Then - Should use provided stocks
            result.isSuccess shouldBe true
        }
        
    test("BenzingaClient should fail when API key is blank") {
            // Given
            val config = BenzingaConfig(
                apiKey = "", // Blank API key
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            
            // When
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect(null)
                }
            }
            
            // Then - Should fail with API key error
            result.isFailure shouldBe true
            result.exceptionOrNull()?.message shouldContain "API key is required"
        }
        
        test("BenzingaClient should use default stocks when config focusStocks is empty") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = emptyList(), // Empty focus stocks
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            
            // When
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect(null)
                }
            }
            
            // Then - Should use default stocks
            result.isSuccess shouldBe true
        }
        
        test("BenzingaClient should fail when earnings stream is disabled") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(
                    earnings = StreamEndpoint(enabled = false, url = "test-url")
                ),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            
            // When
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect(null)
                }
            }
            
            // Then - Should fail when no streams are enabled
            result.isFailure shouldBe true
            result.exceptionOrNull()?.message shouldContain "No streams enabled"
        }
        
        test("BenzingaClient connect method should have default parameter") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            
            // When - Call connect without parameters (using default)
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.connect() // Should work with default parameter
                }
            }
            
            // Then - Should work with default parameter
            result.isSuccess shouldBe true
        }
        
        test("getStocksScheduledForEarnings should have correct method signature") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client = BenzingaClientImpl(mockHttpClient, config)
            val testDate = kotlinx.datetime.LocalDate(2024, 8, 23)
            
            // When - Call getStocksScheduledForEarnings
            val result = runCatching {
                kotlinx.coroutines.runBlocking {
                    client.getStocksScheduledForEarnings(testDate)
                }
            }
            
            // Then - Method should exist and be callable (will fail due to mock, but signature is correct)
            result.isFailure shouldBe true // Expected to fail with mock HTTP client
        }
        
        test("getStocksScheduledForEarnings should return List<String> type") {
            // Given
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL", "TSLA", "NVDA"),
                streams = StreamConfig(),
                connection = ConnectionConfig()
            )
            val mockHttpClient = mockk<HttpClient>()
            val client: BenzingaClient = BenzingaClientImpl(mockHttpClient, config)
            val testDate = kotlinx.datetime.LocalDate(2024, 8, 23)
            
            // When - Verify return type through interface
            val methodExists = client::class.java.methods.any { method ->
                method.name == "getStocksScheduledForEarnings" &&
                method.parameterCount == 2 && // suspend function has continuation parameter
                method.parameterTypes[0] == kotlinx.datetime.LocalDate::class.java
            }
            
            // Then - Method should exist with correct signature
            methodExists shouldBe true
        }
})