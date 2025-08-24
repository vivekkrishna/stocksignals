package com.benzinga.models

import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Contextual
import kotlinx.serialization.Serializable
import java.math.BigDecimal

/**
 * News message from Benzinga WebSocket stream
 */
@Serializable
data class NewsMessage(
    val id: String,
    val title: String,
    val content: String,
    val author: String,
    val created: Instant,
    val updated: Instant? = null,
    val tickers: List<String>,
    val channels: List<String>,
    val tags: List<String>,
    val url: String,
    val images: List<String> = emptyList()
)

/**
 * Earnings message from Benzinga WebSocket stream
 */
@Serializable
data class EarningsMessage(
    val id: String,
    val symbol: String,
    val date: LocalDate,
    val period: String,
    val eps: EarningsData,
    val revenue: RevenueData,
    val guidance: GuidanceData? = null
)

/**
 * EPS data structure with surprise percentage calculation
 */
@Serializable
data class EarningsData(
    @Contextual val actual: BigDecimal,
    @Contextual val estimate: BigDecimal,
    @Contextual val prior: BigDecimal,
    @Contextual val surprisePercent: BigDecimal? = null
) {
    /**
     * Calculate surprise percentage if not provided
     * Formula: ((actual - estimate) / estimate) * 100
     */
    fun calculateSurprisePercent(): BigDecimal? {
        return if (surprisePercent != null) {
            surprisePercent
        } else if (estimate.compareTo(BigDecimal.ZERO) != 0) {
            ((actual - estimate) / estimate * BigDecimal(100)).setScale(2, java.math.RoundingMode.HALF_UP)
        } else {
            null
        }
    }
    
    /**
     * Check if earnings beat estimates
     */
    fun isEarningsBeat(): Boolean = (surprisePercent ?: calculateSurprisePercent())?.let { it > BigDecimal.ZERO } ?: false
    
    /**
     * Check if earnings significantly beat estimates (>5%)
     */
    fun isSignificantBeat(): Boolean = (surprisePercent ?: calculateSurprisePercent())?.let { it > BigDecimal(5) } ?: false
    
    /**
     * Check if earnings significantly missed estimates (<-5%)
     */
    fun isSignificantMiss(): Boolean = (surprisePercent ?: calculateSurprisePercent())?.let { it < BigDecimal(-5) } ?: false
}

/**
 * Revenue data structure with surprise percentage calculation
 */
@Serializable
data class RevenueData(
    @Contextual val actual: BigDecimal,
    @Contextual val estimate: BigDecimal,
    @Contextual val prior: BigDecimal,
    @Contextual val surprisePercent: BigDecimal? = null
) {
    /**
     * Calculate surprise percentage if not provided
     * Formula: ((actual - estimate) / estimate) * 100
     */
    fun calculateSurprisePercent(): BigDecimal? {
        return if (surprisePercent != null) {
            surprisePercent
        } else if (estimate.compareTo(BigDecimal.ZERO) != 0) {
            ((actual - estimate) / estimate * BigDecimal(100)).setScale(2, java.math.RoundingMode.HALF_UP)
        } else {
            null
        }
    }
    
    /**
     * Check if revenue beat estimates
     */
    fun isRevenueBeat(): Boolean = (surprisePercent ?: calculateSurprisePercent())?.let { it > BigDecimal.ZERO } ?: false
    
    /**
     * Check if revenue significantly beat estimates (>3%)
     */
    fun isSignificantBeat(): Boolean = (surprisePercent ?: calculateSurprisePercent())?.let { it > BigDecimal(3) } ?: false
}

/**
 * Calendar event from REST API
 */
@Serializable
data class CalendarEvent(
    val symbol: String,
    val date: LocalDate,
    val period: String,
    @Contextual val epsEstimate: BigDecimal? = null,
    @Contextual val revenueEstimate: BigDecimal? = null,
    val time: String? = null,
    val importance: Importance = Importance.MEDIUM
)

/**
 * Guidance information from earnings (simple version for earnings messages)
 */
@Serializable
data class GuidanceData(
    val epsGuidance: String? = null,
    val revenueGuidance: String? = null
)

/**
 * Comprehensive guidance data from Benzinga Calendar Guidance API
 */
@Serializable
data class CalendarGuidanceData(
    val id: String,
    val date: LocalDate,
    val time: String? = null,
    val ticker: String,
    val exchange: String? = null,
    val name: String? = null,
    val currency: String = "USD",
    val period: String, // Q1, Q2, Q3, Q4, FY
    val periodYear: Int,
    val prelim: String? = null, // Y or N
    val isPrimary: String? = null, // Y, N, or All
    val epsType: String? = null, // Adj, GAAP, FFO
    @Contextual val epsGuidanceEst: BigDecimal? = null,
    @Contextual val epsGuidanceMax: BigDecimal? = null,
    @Contextual val epsGuidanceMin: BigDecimal? = null,
    @Contextual val epsGuidancePriorMax: BigDecimal? = null,
    @Contextual val epsGuidancePriorMin: BigDecimal? = null,
    @Contextual val revenueGuidanceEst: BigDecimal? = null,
    @Contextual val revenueGuidanceMax: BigDecimal? = null,
    @Contextual val revenueGuidanceMin: BigDecimal? = null,
    @Contextual val revenueGuidancePriorMax: BigDecimal? = null,
    @Contextual val revenueGuidancePriorMin: BigDecimal? = null,
    val revenueType: String? = null, // Adj, GAAP, FFO
    val importance: Int = 0, // 0-5
    val notes: String? = null,
    val updated: Long? = null // Unix timestamp
)

/**
 * Quote data from Benzinga Delayed Quote API
 */
@Serializable
data class QuoteData(
    val symbol: String,
    @Contextual val last: BigDecimal,
    @Contextual val open: BigDecimal? = null,
    @Contextual val high: BigDecimal? = null,
    @Contextual val low: BigDecimal? = null,
    @Contextual val close: BigDecimal? = null,
    @Contextual val previousClose: BigDecimal? = null,
    @Contextual val change: BigDecimal? = null,
    @Contextual val changePercent: BigDecimal? = null,
    @Contextual val volume: Long? = null,
    val currency: String = "USD",
    val tradingHalted: Boolean = false,
    val date: String? = null,
    val previousCloseDate: String? = null
)

/**
 * Benzinga API quote response wrapper
 */
@Serializable
data class QuoteResponse(
    val quotes: List<QuoteWrapper>
)

/**
 * Quote wrapper from Benzinga API
 */
@Serializable
data class QuoteWrapper(
    val security: SecurityInfo,
    val quote: QuoteInfo
)

/**
 * Security information
 */
@Serializable
data class SecurityInfo(
    val symbol: String
)

/**
 * Quote information from API
 */
@Serializable
data class QuoteInfo(
    @Contextual val last: BigDecimal,
    @Contextual val open: BigDecimal? = null,
    @Contextual val high: BigDecimal? = null,
    @Contextual val low: BigDecimal? = null,
    @Contextual val close: BigDecimal? = null,
    @Contextual val previousClose: BigDecimal? = null,
    @Contextual val change: BigDecimal? = null,
    @Contextual val changePercent: BigDecimal? = null,
    val volume: Long? = null,
    val currency: String = "USD",
    val tradingHalted: Boolean = false,
    val date: String? = null,
    val previousCloseDate: String? = null
)

/**
 * Benzinga API guidance response wrapper
 */
@Serializable
data class GuidanceResponse(
    val guidance: List<CalendarGuidanceData>
)

/**
 * Benzinga API earnings calendar response wrapper
 */
@Serializable
data class EarningsCalendarResponse(
    val earnings: List<EarningsCalendarItem>
)

/**
 * Individual earnings calendar item from Benzinga API
 */
@Serializable
data class EarningsCalendarItem(
    val id: String,
    val date: String, // YYYY-MM-DD format
    val dateConfirmed: String? = null, // "1" or "0"
    val time: String? = null, // HH:MM:SS format
    val ticker: String,
    val exchange: String? = null,
    val name: String? = null,
    val currency: String = "USD",
    val period: String? = null, // Q1, Q2, Q3, Q4, FY, H1, H2
    val periodYear: Int? = null,
    val epsType: String? = null, // Adj, GAAP, FFO
    val eps: String? = null, // Actual EPS
    val epsEst: String? = null, // EPS estimate
    val epsPrior: String? = null, // Prior period EPS
    val epsSurprise: String? = null, // EPS surprise
    val epsSurprisePercent: String? = null, // EPS surprise percentage
    val revenueType: String? = null, // Adj, GAAP, FFO
    val revenue: String? = null, // Actual revenue
    val revenueEst: String? = null, // Revenue estimate
    val revenuePrior: String? = null, // Prior period revenue
    val revenueSurprise: String? = null, // Revenue surprise
    val revenueSurprisePercent: String? = null, // Revenue surprise percentage
    val importance: Int = 0, // 0-5 importance level
    val notes: String? = null,
    val updated: Long? = null // Unix timestamp
)

/**
 * Event importance level
 */
enum class Importance {
    LOW, MEDIUM, HIGH
}