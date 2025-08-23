package com.benzinga.client

import com.benzinga.config.BenzingaConfig
import com.benzinga.models.EarningsMessage
import com.benzinga.models.NewsMessage
import com.benzinga.models.GuidanceData

import io.ktor.client.*
import io.ktor.client.plugins.websocket.*
import io.ktor.websocket.*
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.*
import kotlinx.serialization.json.*
import mu.KotlinLogging
import java.math.BigDecimal
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.pow
import kotlin.time.Duration.Companion.milliseconds

private val logger = KotlinLogging.logger {}

/**
 * WebSocket connection states
 */
enum class ConnectionState {
    DISCONNECTED, CONNECTING, CONNECTED, RECONNECTING, FAILED
}

/**
 * Manages WebSocket connections to Benzinga streams
 */
class WebSocketManager(
    private val httpClient: HttpClient,
    private val config: BenzingaConfig
) : CoroutineScope {
    override val coroutineContext = SupervisorJob() + Dispatchers.IO
    private val connectionState = AtomicReference(ConnectionState.DISCONNECTED)
    private val newsReconnectAttempts = AtomicInteger(0)
    private val earningsReconnectAttempts = AtomicInteger(0)
    
    private val newsChannel = Channel<NewsMessage>(Channel.UNLIMITED)
    private val earningsChannel = Channel<EarningsMessage>(Channel.UNLIMITED)
    
    private var newsJob: Job? = null
    private var earningsJob: Job? = null
    

    
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }
    
    /**
     * Parse earnings message from Benzinga Calendar Earnings WebSocket stream
     * Handles the specific format from wss://api.benzinga.com/api/v2.1/calendar/earnings/stream
     */
    private fun parseEarningsMessage(frameText: String): EarningsMessage {
        try {
            // Parse the raw JSON to extract earnings data
            val jsonElement = json.parseToJsonElement(frameText)
            val jsonObject = jsonElement.jsonObject
            
            // Extract basic fields from the nested structure
            val id = jsonObject["id"]?.jsonPrimitive?.content ?: "unknown"
            val dataObject = jsonObject["data"]?.jsonObject
            val contentObject = dataObject?.get("content")?.jsonObject
            
            val symbol = contentObject?.get("ticker")?.jsonPrimitive?.content ?: "UNKNOWN"
            val dateStr = contentObject?.get("date")?.jsonPrimitive?.content ?: "2024-01-01"
            val period = contentObject?.get("period")?.jsonPrimitive?.content ?: "Q1"
            
            // Parse EPS data with surprise calculation
            val epsActual = contentObject?.get("eps")?.jsonPrimitive?.content?.toBigDecimalOrNull()
            val epsEstimate = contentObject?.get("eps_est")?.jsonPrimitive?.content?.toBigDecimalOrNull()
            val epsPrior = contentObject?.get("eps_prior")?.jsonPrimitive?.content?.toBigDecimalOrNull()
            
            // Calculate EPS surprise percentage
            val epsSurprisePercent = if (epsActual != null && epsEstimate != null && epsEstimate.compareTo(BigDecimal.ZERO) != 0) {
                ((epsActual - epsEstimate) / epsEstimate * BigDecimal(100)).setScale(2, java.math.RoundingMode.HALF_UP)
            } else null
            
            // Parse Revenue data with surprise calculation
            val revenueActual = contentObject?.get("revenue")?.jsonPrimitive?.content?.toBigDecimalOrNull()
            val revenueEstimate = contentObject?.get("revenue_est")?.jsonPrimitive?.content?.toBigDecimalOrNull()
            val revenuePrior = contentObject?.get("revenue_prior")?.jsonPrimitive?.content?.toBigDecimalOrNull()
            
            // Calculate Revenue surprise percentage
            val revenueSurprisePercent = if (revenueActual != null && revenueEstimate != null && revenueEstimate.compareTo(BigDecimal.ZERO) != 0) {
                ((revenueActual - revenueEstimate) / revenueEstimate * BigDecimal(100)).setScale(2, java.math.RoundingMode.HALF_UP)
            } else null
            
            // Parse guidance information
            val guidanceType = contentObject?.get("guidance_type")?.jsonPrimitive?.content
            val epsGuidance = contentObject?.get("eps_guidance")?.jsonPrimitive?.content
            val revenueGuidance = contentObject?.get("revenue_guidance")?.jsonPrimitive?.content
            
            val guidance = if (guidanceType != null || epsGuidance != null || revenueGuidance != null) {
                com.benzinga.models.GuidanceData(
                    epsGuidance = epsGuidance,
                    revenueGuidance = revenueGuidance
                )
            } else null
            
            return EarningsMessage(
                id = id,
                symbol = symbol,
                date = kotlinx.datetime.LocalDate.parse(dateStr),
                period = period,
                eps = com.benzinga.models.EarningsData(
                    actual = epsActual ?: BigDecimal.ZERO,
                    estimate = epsEstimate ?: BigDecimal.ZERO,
                    prior = epsPrior ?: BigDecimal.ZERO,
                    surprisePercent = epsSurprisePercent
                ),
                revenue = com.benzinga.models.RevenueData(
                    actual = revenueActual ?: BigDecimal.ZERO,
                    estimate = revenueEstimate ?: BigDecimal.ZERO,
                    prior = revenuePrior ?: BigDecimal.ZERO,
                    surprisePercent = revenueSurprisePercent
                ),
                guidance = guidance
            )
        } catch (e: Exception) {
            logger.error(e) { "Error parsing earnings message: $frameText" }
            throw e
        }
    }
    
    /**
     * Connect to news WebSocket stream
     */
    suspend fun connectNewsStream(focusStocks: List<String>): Flow<NewsMessage> = flow {
        val url = "${config.streams.news.url}?token=${config.apiKey}&tickers=${focusStocks.joinToString(",")}"
        
        logger.info { "Connecting to Benzinga news stream for stocks: ${focusStocks.joinToString(",")}" }
        
        newsJob = launch {
            connectWithRetry(
                streamType = "news",
                url = url,
                reconnectAttempts = newsReconnectAttempts,
                messageHandler = { frameText ->
                    try {
                        val message = json.decodeFromString<NewsMessage>(frameText)
                        newsChannel.trySend(message)
                        logger.debug { "Received news message: ${message.id} for ${message.tickers}" }
                    } catch (e: Exception) {
                        logger.error(e) { "Failed to parse news message: $frameText" }
                    }
                }
            )
        }
        
        newsChannel.receiveAsFlow().collect { emit(it) }
    }
    
    /**
     * Connect to Calendar Earnings WebSocket stream
     * URL: wss://api.benzinga.com/api/v2.1/calendar/earnings/stream?token=API_KEY&tickers=AAPL,TSLA,NVDA
     */
    suspend fun connectEarningsStream(focusStocks: List<String>): Flow<EarningsMessage> = flow {
        val url = "${config.streams.earnings.url}?token=${config.apiKey}&tickers=${focusStocks.joinToString(",")}"
        
        logger.info { "Connecting to Benzinga Calendar Earnings WebSocket stream for stocks: ${focusStocks.joinToString(",")}" }
        logger.info { "WebSocket URL: $url" }
        
        earningsJob = launch {
            connectWithRetry(
                streamType = "calendar_earnings",
                url = url,
                reconnectAttempts = earningsReconnectAttempts,
                messageHandler = { frameText ->
                    try {
                        logger.debug { "Raw earnings message received: $frameText" }
                        val message = parseEarningsMessage(frameText)
                        
                        // Signal generation is handled in the Application layer
                        
                        earningsChannel.trySend(message)
                        logger.info { "Processed earnings message: ${message.id} for ${message.symbol} - EPS: ${message.eps.actual} vs ${message.eps.estimate}" }
                    } catch (e: Exception) {
                        logger.error(e) { "Failed to parse earnings message: $frameText" }
                    }
                }
            )
        }
        
        earningsChannel.receiveAsFlow().collect { emit(it) }
    }
    
    /**
     * Connect to WebSocket with retry logic
     */
    private suspend fun connectWithRetry(
        streamType: String,
        url: String,
        reconnectAttempts: AtomicInteger,
        messageHandler: (String) -> Unit
    ) {
        while (reconnectAttempts.get() < config.connection.maxReconnectAttempts) {
            try {
                connectionState.set(ConnectionState.CONNECTING)
                logger.info { "Attempting to connect to $streamType stream (attempt ${reconnectAttempts.get() + 1})" }
                
                httpClient.webSocket(url) {
                    connectionState.set(ConnectionState.CONNECTED)
                    reconnectAttempts.set(0)
                    logger.info { "Successfully connected to $streamType stream" }
                    
                    // Send heartbeat periodically
                    launch {
                        while (true) {
                            delay(config.connection.heartbeatInterval)
                            try {
                                send(Frame.Ping(byteArrayOf()))
                            } catch (e: Exception) {
                                logger.warn(e) { "Failed to send heartbeat to $streamType stream" }
                                break
                            }
                        }
                    }
                    
                    // Process incoming messages
                    for (frame in incoming) {
                        when (frame) {
                            is Frame.Text -> {
                                val frameText = frame.readText()
                                messageHandler(frameText)
                            }
                            is Frame.Close -> {
                                logger.warn { "$streamType stream connection closed: ${frame.readReason()}" }
                                break
                            }
                            is Frame.Pong -> {
                                logger.debug { "Received pong from $streamType stream" }
                            }
                            else -> {
                                logger.debug { "Received frame type: ${frame.frameType} from $streamType stream" }
                            }
                        }
                    }
                }
                
                // Connection closed, attempt reconnection
                logger.warn { "$streamType stream connection closed, attempting reconnection" }
                connectionState.set(ConnectionState.RECONNECTING)
                
            } catch (e: Exception) {
                val attempts = reconnectAttempts.incrementAndGet()
                logger.error(e) { "Failed to connect to $streamType stream (attempt $attempts)" }
                
                if (attempts >= config.connection.maxReconnectAttempts) {
                    logger.error { "Max reconnection attempts reached for $streamType stream" }
                    connectionState.set(ConnectionState.FAILED)
                    break
                }
                
                // Exponential backoff
                val delayMs = config.connection.reconnectDelay.inWholeMilliseconds * (2.0.pow(attempts - 1)).toLong()
                logger.info { "Waiting ${delayMs}ms before reconnecting to $streamType stream" }
                delay(delayMs)
            }
        }
    }
    
    /**
     * Disconnect from all streams
     */
    suspend fun disconnect() {
        logger.info { "Disconnecting from all Benzinga streams" }
        
        newsJob?.cancel()
        earningsJob?.cancel()
        
        newsChannel.close()
        earningsChannel.close()
        
        connectionState.set(ConnectionState.DISCONNECTED)
        logger.info { "Disconnected from all Benzinga streams" }
    }
    
    /**
     * Get current connection state
     */
    fun getConnectionState(): ConnectionState = connectionState.get()
    
    /**
     * Check if streams are healthy
     */
    fun isHealthy(): Boolean {
        return connectionState.get() == ConnectionState.CONNECTED
    }
}