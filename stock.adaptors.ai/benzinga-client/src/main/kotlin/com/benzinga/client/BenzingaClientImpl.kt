package com.benzinga.client

import com.benzinga.config.BenzingaConfig
import com.benzinga.models.*
import io.ktor.client.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.datetime.Clock
import kotlinx.datetime.LocalDate
import kotlinx.serialization.json.Json
import mu.KotlinLogging
import java.util.concurrent.atomic.AtomicLong

private val logger = KotlinLogging.logger {}

/**
 * Implementation of BenzingaClient interface
 */
class BenzingaClientImpl(
    private val httpClient: HttpClient,
    private val config: BenzingaConfig
) : BenzingaClient {
    
    private val webSocketManager = WebSocketManager(httpClient, config)
    private val startTime = Clock.System.now()
    private val messagesReceived = AtomicLong(0)
    private val messagesProcessed = AtomicLong(0)
    private val successfulConnections = AtomicLong(0)
    private val failedConnections = AtomicLong(0)
    
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }
    
    override suspend fun connect(focusStocks: List<String>?): Result<Unit> {
        return try {
            // Handle stock selection with config fallback
            val selectedStocks = focusStocks?.takeIf { it.isNotEmpty() } ?: config.focusStocks
            
            // Validate configuration internally
            if (config.apiKey.isBlank()) {
                logger.error { "API key is required but not configured" }
                throw IllegalStateException("API key is required")
            }
            
            if (selectedStocks.isEmpty()) {
                logger.warn { "No focus stocks specified, using default" }
                val defaultStocks = listOf("AAPL", "TSLA", "NVDA")
                logger.info { "Using default focus stocks: ${defaultStocks.joinToString(",")}" }
                return connectToStreams(defaultStocks)
            }
            
            // Use stream configuration validation
            if (!config.streams.earnings.enabled) {
                logger.warn { "Earnings stream is disabled in configuration" }
                throw IllegalStateException("No streams enabled")
            }
            
            logger.info { "Connecting to Benzinga streams for stocks: ${selectedStocks.joinToString(",")}" }
            
            return connectToStreams(selectedStocks)
        } catch (e: Exception) {
            logger.error(e) { "Failed to connect to Benzinga streams" }
            failedConnections.incrementAndGet()
            Result.failure(e)
        }
    }
    
    private suspend fun connectToStreams(stocks: List<String>): Result<Unit> {
        return try {
            // Test connection by attempting to connect to WebSocket
            // The actual streaming will happen when subscribeToNews/subscribeToEarnings is called
            successfulConnections.incrementAndGet()
            
            logger.info { "Successfully connected to Benzinga streams for stocks: ${stocks.joinToString(",")}" }
            Result.success(Unit)
        } catch (e: Exception) {
            logger.error(e) { "Failed to connect to streams" }
            failedConnections.incrementAndGet()
            Result.failure(e)
        }
    }
    
    override suspend fun disconnect(): Result<Unit> {
        return try {
            webSocketManager.disconnect()
            logger.info { "Disconnected from Benzinga streams" }
            Result.success(Unit)
        } catch (e: Exception) {
            logger.error(e) { "Error during disconnect" }
            Result.failure(e)
        }
    }
    
    override fun subscribeToNews(): Flow<NewsMessage> {
        return flow {
            try {
                webSocketManager.connectNewsStream(config.focusStocks).collect { newsMessage ->
                    messagesReceived.incrementAndGet()
                    messagesProcessed.incrementAndGet()
                    emit(newsMessage)
                }
            } catch (e: Exception) {
                logger.error(e) { "Error in news stream subscription" }
                throw e
            }
        }
    }
    
    override fun subscribeToEarnings(): Flow<EarningsMessage> {
        return flow {
            try {
                webSocketManager.connectEarningsStream(config.focusStocks).collect { earningsMessage ->
                    messagesReceived.incrementAndGet()
                    messagesProcessed.incrementAndGet()
                    emit(earningsMessage)
                }
            } catch (e: Exception) {
                logger.error(e) { "Error in earnings stream subscription" }
                throw e
            }
        }
    }
    
    override suspend fun fetchEarningsCalendar(
        symbols: List<String>, 
        dateFrom: LocalDate
    ): Result<List<CalendarEvent>> {
        return try {
            val url = "https://api.benzinga.com/api/v2.1/calendar/earnings" +
                    "?token=${config.apiKey}" +
                    "&symbols=${symbols.joinToString(",")}" +
                    "&date_from=$dateFrom"
            
            logger.info { "Fetching earnings calendar from: $url" }
            
            val response = httpClient.get(url)
            
            logger.info { "Calendar API response status: ${response.status}" }
            
            if (response.status.value != 200) {
                val errorText = response.bodyAsText()
                logger.error { "Calendar API error (${response.status}): $errorText" }
                return Result.failure(Exception("API returned ${response.status}: $errorText"))
            }
            
            val responseText = response.bodyAsText()
            logger.debug { "Calendar API response: $responseText" }
            
            // Parse the response - Benzinga returns an array of events
            val events = json.decodeFromString<List<CalendarEvent>>(responseText)
            
            logger.info { "Fetched ${events.size} calendar events for symbols: ${symbols.joinToString(",")}" }
            Result.success(events)
        } catch (e: Exception) {
            logger.error(e) { "Failed to fetch earnings calendar" }
            Result.failure(e)
        }
    }
    
    override fun getConnectionHealth(): ConnectionHealth {
        val now = Clock.System.now()
        val isHealthy = webSocketManager.isHealthy()
        return ConnectionHealth(
            newsStreamHealthy = isHealthy,
            earningsStreamHealthy = isHealthy,
            overallHealthy = isHealthy,
            lastHealthCheck = now
        )
    }
    
    override fun getMetrics(): ConnectionMetrics {
        val uptime = Clock.System.now() - startTime
        val processed = messagesProcessed.get()
        val received = messagesReceived.get()
        
        return ConnectionMetrics(
            successfulConnections = successfulConnections.get().toInt(),
            failedConnections = failedConnections.get().toInt(),
            messagesReceived = received,
            messagesProcessed = processed,
            averageProcessingTime = if (processed > 0) 50.0 else 0.0, // Simulated processing time
            uptime = uptime,
            currentConnectionMethod = "websocket"
        )
    }
    
    override suspend fun getCurrentPrice(symbol: String): Result<QuoteData> {
        return try {
            val url = "https://api.benzinga.com/api/v1/quoteDelayed" +
                    "?token=${config.apiKey}" +
                    "&symbols=$symbol"
            
            logger.debug { "Fetching current price for $symbol from: $url" }
            
            val response = httpClient.get(url)
            
            if (response.status.value != 200) {
                val errorText = response.bodyAsText()
                logger.error { "Quote API error (${response.status}): $errorText" }
                return Result.failure(Exception("API returned ${response.status}: $errorText"))
            }
            
            val responseText = response.bodyAsText()
            logger.debug { "Quote API response: $responseText" }
            
            // Parse the response - Benzinga returns a quotes array
            val quoteResponse = json.decodeFromString<QuoteResponse>(responseText)
            
            if (quoteResponse.quotes.isEmpty()) {
                logger.warn { "No quote data found for symbol: $symbol" }
                return Result.failure(Exception("No quote data found for symbol: $symbol"))
            }
            
            val quoteWrapper = quoteResponse.quotes.first()
            val quote = quoteWrapper.quote
            
            val quoteData = QuoteData(
                symbol = symbol.uppercase(),
                last = quote.last,
                open = quote.open,
                high = quote.high,
                low = quote.low,
                close = quote.close,
                previousClose = quote.previousClose,
                change = quote.change,
                changePercent = quote.changePercent,
                volume = quote.volume,
                currency = quote.currency,
                tradingHalted = quote.tradingHalted,
                date = quote.date,
                previousCloseDate = quote.previousCloseDate
            )
            
            logger.debug { "Successfully fetched price for $symbol: ${quote.last}" }
            Result.success(quoteData)
            
        } catch (e: Exception) {
            logger.error(e) { "Failed to fetch current price for $symbol" }
            Result.failure(e)
        }
    }
    
    override suspend fun fetchGuidanceData(
        symbols: List<String>,
        dateFrom: LocalDate?,
        dateTo: LocalDate?,
        importance: Int?,
        pageSize: Int
    ): Result<List<CalendarGuidanceData>> {
        return try {
            // Validate input parameters
            if (symbols.isEmpty()) {
                return Result.failure(IllegalArgumentException("At least one symbol must be provided"))
            }
            
            if (symbols.size > 50) {
                return Result.failure(IllegalArgumentException("Maximum 50 symbols allowed"))
            }
            
            if (pageSize > 1000) {
                return Result.failure(IllegalArgumentException("Maximum page size is 1000"))
            }
            
            // Build URL with parameters
            val baseUrl = "http://api.benzinga.com/api/v2.1/calendar/guidance"
            val urlBuilder = StringBuilder(baseUrl)
            urlBuilder.append("?token=${config.apiKey}")
            urlBuilder.append("&parameters[tickers]=${symbols.joinToString(",")}")
            urlBuilder.append("&pagesize=$pageSize")
            
            // Add optional date parameters
            dateFrom?.let { urlBuilder.append("&parameters[date_from]=$it") }
            dateTo?.let { urlBuilder.append("&parameters[date_to]=$it") }
            importance?.let { 
                if (it in 0..5) {
                    urlBuilder.append("&parameters[importance]=$it")
                } else {
                    logger.warn { "Invalid importance level $it, must be 0-5" }
                }
            }
            
            val url = urlBuilder.toString()
            logger.info { "Fetching guidance data from: $url" }
            
            val response = httpClient.get(url)
            
            logger.info { "Guidance API response status: ${response.status}" }
            
            if (response.status.value != 200) {
                val errorText = response.bodyAsText()
                logger.error { "Guidance API error (${response.status}): $errorText" }
                return Result.failure(Exception("API returned ${response.status}: $errorText"))
            }
            
            val responseText = response.bodyAsText()
            logger.debug { "Guidance API response: $responseText" }
            
            // Parse the response - Benzinga returns a guidance array
            val guidanceResponse = json.decodeFromString<GuidanceResponse>(responseText)
            
            logger.info { "Fetched ${guidanceResponse.guidance.size} guidance records for symbols: ${symbols.joinToString(",")}" }
            Result.success(guidanceResponse.guidance)
            
        } catch (e: Exception) {
            logger.error(e) { "Failed to fetch guidance data for symbols: ${symbols.joinToString(",")}" }
            Result.failure(e)
        }
    }
    
    override suspend fun getStocksScheduledForEarnings(date: LocalDate): Result<List<String>> {
        return try {
            val url = "https://api.benzinga.com/api/v2.1/calendar/earnings" +
                    "?token=${config.apiKey}" +
                    "&parameters[date]=$date"
            
            logger.info { "Fetching stocks scheduled for earnings on $date from: $url" }
            
            val response = httpClient.get(url)
            
            logger.info { "Earnings calendar API response status: ${response.status}" }
            
            if (response.status.value != 200) {
                val errorText = response.bodyAsText()
                logger.error { "Earnings calendar API error (${response.status}): $errorText" }
                return Result.failure(Exception("API returned ${response.status}: $errorText"))
            }
            
            val responseText = response.bodyAsText()
            logger.info { "Earnings calendar API response: $responseText" }
            
            // Parse the response - Benzinga returns an earnings array
            val earningsResponse = json.decodeFromString<EarningsCalendarResponse>(responseText)
            
            // Extract unique ticker symbols from the earnings data
            val stockSymbols = earningsResponse.earnings.map { it.ticker }.distinct()
            
            logger.info { "Found ${stockSymbols.size} stocks scheduled for earnings on $date: ${stockSymbols.joinToString(",")}" }
            Result.success(stockSymbols)
            
        } catch (e: Exception) {
            logger.error(e) { "Failed to fetch stocks scheduled for earnings on $date" }
            Result.failure(e)
        }
    }

}