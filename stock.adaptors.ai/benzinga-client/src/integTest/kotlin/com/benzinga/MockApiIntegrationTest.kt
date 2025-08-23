package com.benzinga

import com.benzinga.client.BenzingaClient
import com.benzinga.client.BenzingaClientImpl
import com.benzinga.config.BenzingaConfig
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.collections.shouldHaveSize
import io.kotest.matchers.comparables.shouldBeGreaterThan
import io.kotest.matchers.should
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import io.ktor.client.*
import io.ktor.client.engine.mock.*
import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.client.plugins.websocket.*
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import kotlinx.coroutines.flow.take
import kotlinx.coroutines.flow.toList
import kotlinx.serialization.json.Json
import mu.KotlinLogging
import java.math.BigDecimal

private val logger = KotlinLogging.logger {}

/**
 * Mock-based integration tests for CI/CD pipeline
 * 
 * These tests use MockEngine to simulate Benzinga API responses
 * and validate the complete signal processing pipeline without
 * requiring external API access.
 */
class MockApiIntegrationTest : FunSpec({
    
    lateinit var mockHttpClient: HttpClient
    lateinit var benzingaClient: BenzingaClient
    
    beforeTest {
        val mockEngine = MockEngine { request ->
            when {
                request.url.toString().contains("news/stream") -> {
                    respond(
                        content = loadMockNewsResponse(),
                        status = HttpStatusCode.OK,
                        headers = headersOf(HttpHeaders.ContentType, "application/json")
                    )
                }
                request.url.toString().contains("earnings/stream") -> {
                    respond(
                        content = loadMockEarningsResponse(),
                        status = HttpStatusCode.OK,
                        headers = headersOf(HttpHeaders.ContentType, "application/json")
                    )
                }
                request.url.toString().contains("calendar/earnings") -> {
                    respond(
                        content = loadMockCalendarResponse(),
                        status = HttpStatusCode.OK,
                        headers = headersOf(HttpHeaders.ContentType, "application/json")
                    )
                }
                else -> {
                    respond("Not Found", HttpStatusCode.NotFound)
                }
            }
        }
        
        mockHttpClient = HttpClient(mockEngine) {
            install(WebSockets)
            install(ContentNegotiation) {
                json(Json {
                    ignoreUnknownKeys = true
                    isLenient = true
                })
            }
        }
        
        val config = BenzingaConfig(
            apiKey = "test-api-key",
            focusStocks = listOf("AAPL", "TSLA", "NVDA")
        )
        
        benzingaClient = BenzingaClientImpl(
            httpClient = mockHttpClient,
            config = config
        )
    }
    
    afterTest {
        benzingaClient.disconnect()
        mockHttpClient.close()
    }
    
    context("Mock WebSocket Integration Tests") {
        
        test("should process mock news messages and emit raw data") {
            logger.info { "Testing mock news message processing..." }
            
            val result = benzingaClient.connect(listOf("AAPL", "TSLA"))
            result.isSuccess shouldBe true
            
            val messages = benzingaClient.subscribeToNews().take(3).toList()
            
            messages shouldHaveSize 3
            messages.forEach { message ->
                message.tickers should { tickers -> tickers.any { it in listOf("AAPL", "TSLA", "NVDA") } }
                message.id shouldNotBe null
                message.title shouldNotBe ""
                message.content shouldNotBe ""
                message.author shouldNotBe ""
                message.created shouldNotBe null
                
                logger.info { "✅ Validated message: ${message.tickers.joinToString(",")} - ${message.title}" }
            }
            
            logger.info { "✅ Mock news processing test passed" }
        }
        
        test("should process mock earnings messages and return raw data") {
            logger.info { "Testing mock earnings message processing..." }
            
            benzingaClient.connect(listOf("AAPL")).isSuccess shouldBe true
            
            val messages = benzingaClient.subscribeToEarnings().take(2).toList()
            
            messages shouldHaveSize 2
            messages.forEach { message ->
                message.symbol shouldBe "AAPL"
                message.id shouldNotBe null
                message.date shouldNotBe null
                message.period shouldNotBe ""
                message.eps.actual shouldNotBe null
                message.eps.estimate shouldNotBe null
                message.revenue.actual shouldNotBe null
                message.revenue.estimate shouldNotBe null
                
                logger.info { 
                    "✅ Validated earnings message: ${message.symbol} - " +
                    "EPS: ${message.eps.actual} vs ${message.eps.estimate}, " +
                    "Revenue: ${message.revenue.actual} vs ${message.revenue.estimate}"
                }
            }
            
            logger.info { "✅ Mock earnings processing test passed" }
        }
        
        test("should handle connection failures gracefully") {
            logger.info { "Testing connection failure handling..." }
            
            val failingEngine = MockEngine { request ->
                respond("Internal Server Error", HttpStatusCode.InternalServerError)
            }
            
            val failingClient = HttpClient(failingEngine) {
                install(WebSockets)
                install(ContentNegotiation) { json() }
            }
            
            val config = BenzingaConfig(
                apiKey = "test-api-key",
                focusStocks = listOf("AAPL")
            )
            
            val failingBenzingaClient = BenzingaClientImpl(
                httpClient = failingClient,
                config = config
            )
            
            val result = failingBenzingaClient.connect(listOf("AAPL"))
            result.isFailure shouldBe true
            
            val health = failingBenzingaClient.getConnectionHealth()
            health.overallHealthy shouldBe false
            
            failingClient.close()
            
            logger.info { "✅ Connection failure handling test passed" }
        }
        
        test("should validate raw message structure") {
            logger.info { "Testing raw message structure validation..." }
            
            benzingaClient.connect(listOf("AAPL", "TSLA")).isSuccess shouldBe true
            
            val newsMessages = benzingaClient.subscribeToNews().take(3).toList()
            
            newsMessages.forEach { message ->
                // Validate required fields
                message.id shouldNotBe ""
                message.title shouldNotBe ""
                message.content shouldNotBe ""
                message.author shouldNotBe ""
                message.created shouldNotBe null
                message.tickers should { it.isNotEmpty() }
                message.channels should { it.isNotEmpty() }
                message.tags should { it.isNotEmpty() }
                message.url shouldNotBe ""
                
                logger.info { 
                    "✅ Message structure validated: ${message.tickers.joinToString(",")} - " +
                    "channels: ${message.channels.joinToString(",")}, tags: ${message.tags.joinToString(",")}"
                }
            }
            
            logger.info { "✅ Message structure validation test passed" }
        }
        
        test("should validate raw message content parsing") {
            logger.info { "Testing raw message content parsing..." }
            
            benzingaClient.connect(listOf("AAPL")).isSuccess shouldBe true
            
            val messages = benzingaClient.subscribeToNews().take(3).toList()
            
            messages.forEach { message ->
                // Validate that raw content is preserved without processing
                message.title should { it.isNotEmpty() }
                message.content should { it.isNotEmpty() }
                
                // Validate that tags and channels are preserved as-is
                message.tags should { it.isNotEmpty() }
                message.channels should { it.isNotEmpty() }
                
                // Check for specific content based on mock data
                when {
                    message.title.contains("beats", ignoreCase = true) -> {
                        message.tags should { it.contains("beat") }
                    }
                    message.title.contains("misses", ignoreCase = true) -> {
                        message.tags should { it.contains("miss") }
                    }
                }
                
                logger.info { 
                    "✅ Content validated: ${message.tickers.joinToString(",")} - " +
                    "\"${message.title}\" with tags: ${message.tags.joinToString(",")}"
                }
            }
            
            logger.info { "✅ Content parsing test passed" }
        }
    }
    
    context("Mock REST API Tests") {
        
        test("should fetch mock earnings calendar data") {
            logger.info { "Testing mock earnings calendar API..." }
            
            val result = benzingaClient.fetchEarningsCalendar(
                symbols = listOf("AAPL", "TSLA"),
                dateFrom = kotlinx.datetime.LocalDate.fromEpochDays(19000) // Arbitrary future date
            )
            
            result.isSuccess shouldBe true
            val events = result.getOrThrow()
            
            events shouldHaveSize 2
            events.forEach { event ->
                event.symbol should { it in listOf("AAPL", "TSLA") }
                event.date shouldNotBe null
                event.epsEstimate shouldNotBe null
                
                logger.info { 
                    "✅ Calendar event validated: ${event.symbol} on ${event.date} " +
                    "(EPS est: ${event.epsEstimate})"
                }
            }
            
            logger.info { "✅ Mock calendar API test passed" }
        }
    }
    
}) {
    companion object {
        
        /**
         * Load mock news response data
         */
        private fun loadMockNewsResponse(): String {
            return """
            [
                {
                    "id": "news_1",
                    "title": "Apple beats Q1 earnings expectations",
                    "content": "Apple Inc. reported strong Q1 results with EPS of $2.46 vs $2.35 expected. The company also raised guidance for the next quarter.",
                    "author": "Benzinga Newsdesk",
                    "created": "2024-01-25T21:30:00Z",
                    "tickers": ["AAPL"],
                    "channels": ["earnings", "guidance"],
                    "tags": ["earnings", "beat", "guidance"],
                    "url": "https://www.benzinga.com/news/earnings/24/01/apple-beats-q1"
                },
                {
                    "id": "news_2", 
                    "title": "Tesla announces new Gigafactory in Texas",
                    "content": "Tesla Inc. announced plans for a new Gigafactory in Austin, Texas, expected to increase production capacity by 50%.",
                    "author": "Benzinga Reporter",
                    "created": "2024-01-25T20:15:00Z",
                    "tickers": ["TSLA"],
                    "channels": ["news"],
                    "tags": ["expansion", "manufacturing"],
                    "url": "https://www.benzinga.com/news/24/01/tesla-gigafactory-texas"
                },
                {
                    "id": "news_3",
                    "title": "NVIDIA misses revenue estimates despite AI growth",
                    "content": "NVIDIA Corp. reported revenue below analyst estimates despite strong AI chip demand. The company cited supply chain constraints.",
                    "author": "Benzinga Tech",
                    "created": "2024-01-25T19:45:00Z",
                    "tickers": ["NVDA"],
                    "channels": ["earnings"],
                    "tags": ["earnings", "miss", "ai"],
                    "url": "https://www.benzinga.com/news/earnings/24/01/nvidia-q1-results"
                }
            ]
            """.trimIndent()
        }
        
        /**
         * Load mock earnings response data
         */
        private fun loadMockEarningsResponse(): String {
            return """
            [
                {
                    "id": "earnings_1",
                    "symbol": "AAPL",
                    "date": "2024-01-25",
                    "period": "Q1",
                    "eps": {
                        "actual": 2.46,
                        "estimate": 2.35,
                        "prior": 2.18
                    },
                    "revenue": {
                        "actual": 119.58,
                        "estimate": 117.91,
                        "prior": 117.15
                    },
                    "guidance": {
                        "epsGuidance": "2.50-2.60",
                        "revenueGuidance": "120-125"
                    }
                },
                {
                    "id": "earnings_2",
                    "symbol": "AAPL", 
                    "date": "2024-01-25",
                    "period": "Q1",
                    "eps": {
                        "actual": 2.40,
                        "estimate": 2.35,
                        "prior": 2.18
                    },
                    "revenue": {
                        "actual": 116.50,
                        "estimate": 117.91,
                        "prior": 117.15
                    }
                }
            ]
            """.trimIndent()
        }
        
        /**
         * Load mock calendar response data
         */
        private fun loadMockCalendarResponse(): String {
            return """
            [
                {
                    "symbol": "AAPL",
                    "date": "2024-02-01",
                    "period": "Q2",
                    "epsEstimate": 2.45,
                    "revenueEstimate": 118.5,
                    "time": "after-market",
                    "importance": "HIGH"
                },
                {
                    "symbol": "TSLA",
                    "date": "2024-02-03", 
                    "period": "Q1",
                    "epsEstimate": 0.85,
                    "revenueEstimate": 25.2,
                    "time": "after-market",
                    "importance": "HIGH"
                }
            ]
            """.trimIndent()
        }
    }
}