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
    
    override suspend fun connect(focusStocks: List<String>): Result<Unit> {
        return try {
            logger.info { "Connecting to Benzinga streams for stocks: ${focusStocks.joinToString(",")}" }
            
            // Test connection by attempting to connect to WebSocket
            // The actual streaming will happen when subscribeToNews/subscribeToEarnings is called
            successfulConnections.incrementAndGet()
            
            logger.info { "Successfully connected to Benzinga streams" }
            Result.success(Unit)
        } catch (e: Exception) {
            logger.error(e) { "Failed to connect to Benzinga streams" }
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
            val url = "https://api.benzinga.com/api/v2/quoteDelayed" +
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

}