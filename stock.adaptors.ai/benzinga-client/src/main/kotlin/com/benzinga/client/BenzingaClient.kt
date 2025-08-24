package com.benzinga.client

import com.benzinga.models.*
import kotlinx.coroutines.flow.Flow
import kotlinx.datetime.LocalDate

/**
 * Main interface for Benzinga API client
 */
interface BenzingaClient {
    
    /**
     * Connect to Benzinga WebSocket streams
     * @param focusStocks Optional stock list - if null/empty, uses config.focusStocks
     */
    suspend fun connect(focusStocks: List<String>? = null): Result<Unit>
    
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
    
    /**
     * Fetch guidance data from Benzinga Calendar Guidance API
     * @param symbols List of stock symbols (max 50)
     * @param dateFrom Optional start date for guidance data
     * @param dateTo Optional end date for guidance data
     * @param importance Optional importance level filter (0-5)
     * @param pageSize Optional page size (max 1000)
     * @return Result containing list of guidance data
     */
    suspend fun fetchGuidanceData(
        symbols: List<String>,
        dateFrom: LocalDate? = null,
        dateTo: LocalDate? = null,
        importance: Int? = null,
        pageSize: Int = 100
    ): Result<List<CalendarGuidanceData>>
    
    /**
     * Get list of stock symbols scheduled for earnings announcements on a specific date
     * @param date The date to query for earnings announcements (YYYY-MM-DD format)
     * @return Result containing list of stock symbols scheduled for earnings on the given date
     */
    suspend fun getStocksScheduledForEarnings(date: LocalDate): Result<List<String>>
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