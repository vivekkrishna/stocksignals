package com.benzinga.client

import com.benzinga.models.*
import kotlinx.coroutines.flow.Flow
import kotlinx.datetime.LocalDate

/**
 * Main interface for Benzinga API client
 */
interface BenzingaClient {
    
    /**
     * Connect to Benzinga WebSocket streams for the specified focus stocks
     */
    suspend fun connect(focusStocks: List<String>): Result<Unit>
    
    /**
     * Disconnect from all WebSocket streams
     */
    suspend fun disconnect(): Result<Unit>
    
    /**
     * Subscribe to real-time news messages
     * @return Flow of NewsMessage objects
     */
    fun subscribeToNews(): Flow<NewsMessage>
    
    /**
     * Subscribe to real-time earnings messages
     * @return Flow of EarningsMessage objects
     */
    fun subscribeToEarnings(): Flow<EarningsMessage>
    
    /**
     * Fetch earnings calendar data for pre-computation
     * @param symbols List of stock symbols
     * @param dateFrom Start date for calendar events
     * @return Result containing list of calendar events
     */
    suspend fun fetchEarningsCalendar(
        symbols: List<String>, 
        dateFrom: LocalDate
    ): Result<List<CalendarEvent>>
    
    /**
     * Get current connection health status
     */
    fun getConnectionHealth(): ConnectionHealth
    
    /**
     * Get connection metrics and statistics
     */
    fun getMetrics(): ConnectionMetrics
    
    /**
     * Get current price for a stock symbol using Benzinga Delayed Quote API
     * @param symbol Stock symbol (e.g., "AAPL")
     * @return Result containing QuoteData with current price information
     */
    suspend fun getCurrentPrice(symbol: String): Result<QuoteData>
}

/**
 * Connection health status
 */
data class ConnectionHealth(
    val newsStreamHealthy: Boolean,
    val earningsStreamHealthy: Boolean,
    val overallHealthy: Boolean,
    val lastHealthCheck: kotlinx.datetime.Instant
)

/**
 * Connection metrics and statistics
 */
data class ConnectionMetrics(
    val successfulConnections: Int,
    val failedConnections: Int,
    val messagesReceived: Long,
    val messagesProcessed: Long,
    val averageProcessingTime: Double,
    val uptime: kotlin.time.Duration,
    val currentConnectionMethod: String
)