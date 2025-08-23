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
 * Guidance information from earnings
 */
@Serializable
data class GuidanceData(
    val epsGuidance: String? = null,
    val revenueGuidance: String? = null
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
 * Event importance level
 */
enum class Importance {
    LOW, MEDIUM, HIGH
}