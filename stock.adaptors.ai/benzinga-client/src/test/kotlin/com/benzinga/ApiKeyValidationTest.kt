package com.benzinga

import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import io.ktor.client.*
import io.ktor.client.engine.cio.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import kotlinx.coroutines.runBlocking
import mu.KotlinLogging

private val logger = KotlinLogging.logger {}

/**
 * Simple API key validation test
 * Tests the provided Benzinga API key before running full integration tests
 */
class ApiKeyValidationTest : FunSpec({
    
    val apiKey = "bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5"
    
    test("should validate Benzinga API key") {
        logger.info { "🔑 Testing Benzinga API key: ${apiKey.take(8)}...${apiKey.takeLast(4)}" }
        
        val httpClient = HttpClient(CIO)
        
        try {
            val response = runBlocking {
                httpClient.get("https://api.benzinga.com/api/v2/news") {
                    parameter("token", apiKey)
                    parameter("pagesize", "1")
                    parameter("displayOutput", "full")
                }
            }
            
            logger.info { "📊 API Response Status: ${response.status}" }
            
            when (response.status) {
                HttpStatusCode.OK -> {
                    logger.info { "✅ API key is valid and working!" }
                    val responseText = response.bodyAsText()
                    logger.info { "📰 Sample response length: ${responseText.length} characters" }
                    
                    response.status shouldBe HttpStatusCode.OK
                    responseText shouldNotBe ""
                }
                HttpStatusCode.Unauthorized -> {
                    logger.error { "❌ Invalid API key - check your Benzinga API key" }
                    throw AssertionError("Invalid API key")
                }
                HttpStatusCode.TooManyRequests -> {
                    logger.warn { "⚠️ Rate limit exceeded - API key is valid but you've hit the limit" }
                    response.status shouldBe HttpStatusCode.TooManyRequests
                }
                else -> {
                    logger.error { "❌ Unexpected response: ${response.status}" }
                    val responseText = response.bodyAsText()
                    logger.error { "Response body: $responseText" }
                    throw AssertionError("Unexpected API response: ${response.status}")
                }
            }
            
        } catch (e: Exception) {
            logger.error(e) { "💥 Network error testing API key" }
            throw e
        } finally {
            httpClient.close()
        }
    }
    
    test("should validate API key format") {
        logger.info { "🔍 Validating API key format..." }
        
        // Basic format validation
        apiKey.length shouldBe 35 // Expected length for Benzinga API keys
        apiKey shouldBe "bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5"
        apiKey.startsWith("bz.") shouldBe true
        
        logger.info { "✅ API key format is valid" }
    }
})