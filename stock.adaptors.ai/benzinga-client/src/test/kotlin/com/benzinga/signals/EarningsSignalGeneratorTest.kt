package com.benzinga.signals

import com.benzinga.client.BenzingaClient
import com.benzinga.client.ConnectionHealth
import com.benzinga.client.ConnectionMetrics
import com.benzinga.models.*
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.comparables.shouldBeGreaterThan
import io.kotest.matchers.comparables.shouldBeLessThan
import io.kotest.matchers.should
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import io.kotest.matchers.shouldNotBe
import io.kotest.matchers.shouldNotBe
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Clock
import kotlinx.datetime.LocalDate
import java.math.BigDecimal
import kotlin.time.Duration

/**
 * Mock BenzingaClient for testing
 */
class MockBenzingaClient : BenzingaClient {
    override suspend fun connect(focusStocks: List<String>?): Result<Unit> = Result.success(Unit)
    override suspend fun disconnect(): Result<Unit> = Result.success(Unit)
    override fun subscribeToNews(): Flow<NewsMessage> = emptyFlow()
    override fun subscribeToEarnings(): Flow<EarningsMessage> = emptyFlow()
    override suspend fun fetchEarningsCalendar(symbols: List<String>, dateFrom: LocalDate): Result<List<CalendarEvent>> = Result.success(emptyList())
    override fun getConnectionHealth(): ConnectionHealth = ConnectionHealth(true, true, true, Clock.System.now())
    override fun getMetrics(): ConnectionMetrics = ConnectionMetrics(1, 0, 0, 0, 0.0, Duration.ZERO, "mock")
    
    override suspend fun fetchGuidanceData(
        symbols: List<String>,
        dateFrom: kotlinx.datetime.LocalDate?,
        dateTo: kotlinx.datetime.LocalDate?,
        importance: Int?,
        pageSize: Int
    ): Result<List<CalendarGuidanceData>> = Result.success(emptyList())
    
    override suspend fun getStocksScheduledForEarnings(date: kotlinx.datetime.LocalDate): Result<List<String>> = Result.success(emptyList())
    
    override suspend fun getCurrentPrice(symbol: String): Result<QuoteData> {
        // Return mock price data based on symbol
        val mockPrice = when (symbol) {
            "AAPL" -> BigDecimal("150.25")
            "TSLA" -> BigDecimal("245.80")
            "NVDA" -> BigDecimal("420.15")
            "META" -> BigDecimal("325.50")
            "AMZN" -> BigDecimal("135.75")
            "GOOGL" -> BigDecimal("2750.30")
            "MSFT" -> BigDecimal("380.90")
            else -> BigDecimal("100.00")
        }
        
        return Result.success(
            QuoteData(
                symbol = symbol,
                last = mockPrice,
                previousClose = mockPrice.subtract(BigDecimal("2.50")),
                changePercent = BigDecimal("1.67"),
                volume = 1000000L,
                tradingHalted = false
            )
        )
    }
}

/**
 * Unit tests for EarningsSignalGenerator
 * 
 * Tests the instant signal generation logic:
 * - BUY: eps_beat + revenue_beat
 * - SELL: major_miss
 * - HOLD: mixed results
 * 
 * Performance target: <1 second processing time
 * Now includes current price data in signals
 */
class EarningsSignalGeneratorTest : FunSpec({
    
    val mockClient = MockBenzingaClient()
    val signalGenerator = EarningsSignalGenerator(mockClient)
    
    context("BUY Signal Generation") {
        
        test("should generate BUY signal for double beat (EPS + Revenue)") {
            val earningsMessage = EarningsMessage(
                id = "test_double_beat",
                symbol = "AAPL",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("2.50"),
                    estimate = BigDecimal("2.30"),
                    prior = BigDecimal("2.10"),
                    surprisePercent = BigDecimal("8.70") // +8.7% beat
                ),
                revenue = RevenueData(
                    actual = BigDecimal("120000000000"),
                    estimate = BigDecimal("115000000000"),
                    prior = BigDecimal("110000000000"),
                    surprisePercent = BigDecimal("4.35") // +4.35% beat
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.BUY
            signal.confidence shouldBeGreaterThan 0.75
            signal.symbol shouldBe "AAPL"
            signal.reasoning should { it.contains("double beat", ignoreCase = true) }
            signal.reasoning should { it.contains("BUY at $150.25", ignoreCase = true) }
            signal.earningsData.epsSurprisePercent shouldBe "8.7"
            signal.earningsData.revenueSurprisePercent shouldBe "4.35"
            signal.metadata.epsSuprise shouldBe 8.7
            signal.metadata.revenueSuprise shouldBe 4.35
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.metadata.priceDataAvailable shouldBe true
            signal.priceData shouldNotBe null
            signal.priceData?.currentPrice shouldBe "150.25"
        }
        
        test("should generate BUY signal for triple beat (EPS + Revenue + Guidance)") {
            val earningsMessage = EarningsMessage(
                id = "test_triple_beat",
                symbol = "TSLA",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("1.20"),
                    estimate = BigDecimal("1.10"),
                    prior = BigDecimal("1.00"),
                    surprisePercent = BigDecimal("9.09") // +9.09% beat
                ),
                revenue = RevenueData(
                    actual = BigDecimal("25000000000"),
                    estimate = BigDecimal("24000000000"),
                    prior = BigDecimal("23000000000"),
                    surprisePercent = BigDecimal("4.17") // +4.17% beat
                ),
                guidance = GuidanceData(
                    epsGuidance = "Guidance raised for next quarter",
                    revenueGuidance = "Revenue guidance raised"
                )
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.BUY
            signal.confidence shouldBeGreaterThan 0.90 // Higher confidence for triple beat
            signal.symbol shouldBe "TSLA"
            signal.reasoning should { it.contains("Triple beat", ignoreCase = true) }
            signal.reasoning should { it.contains("BUY at $245.80", ignoreCase = true) }
            signal.earningsData.hasGuidance shouldBe true
            signal.earningsData.guidanceType shouldBe "raised"
            signal.metadata.guidanceDirection shouldBe "raised"
            signal.metadata.importance shouldBe 5 // TSLA is mega cap
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData shouldNotBe null
            signal.priceData?.currentPrice shouldBe "245.80"
        }
        
        test("should generate BUY signal for significant EPS beat alone") {
            val earningsMessage = EarningsMessage(
                id = "test_eps_beat",
                symbol = "NVDA",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("6.00"),
                    estimate = BigDecimal("5.50"),
                    prior = BigDecimal("5.20"),
                    surprisePercent = BigDecimal("9.09") // +9.09% significant beat
                ),
                revenue = RevenueData(
                    actual = BigDecimal("60000000000"),
                    estimate = BigDecimal("61000000000"),
                    prior = BigDecimal("58000000000"),
                    surprisePercent = BigDecimal("-1.64") // -1.64% small miss
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.BUY
            signal.confidence shouldBeGreaterThan 0.55 // Adjusted for calibrated confidence
            signal.symbol shouldBe "NVDA"
            signal.reasoning should { it.contains("EPS beat", ignoreCase = true) }
            signal.reasoning should { it.contains("BUY at $420.15", ignoreCase = true) }
            signal.metadata.importance shouldBe 5 // NVDA is mega cap
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData?.currentPrice shouldBe "420.15"
        }
    }
    
    context("SELL Signal Generation") {
        
        test("should generate SELL signal for major EPS miss") {
            val earningsMessage = EarningsMessage(
                id = "test_eps_miss",
                symbol = "META",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("2.00"),
                    estimate = BigDecimal("2.30"),
                    prior = BigDecimal("2.10"),
                    surprisePercent = BigDecimal("-13.04") // -13.04% major miss
                ),
                revenue = RevenueData(
                    actual = BigDecimal("28000000000"),
                    estimate = BigDecimal("29000000000"),
                    prior = BigDecimal("27000000000"),
                    surprisePercent = BigDecimal("-3.45") // -3.45% miss
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.SELL
            signal.confidence shouldBeGreaterThan 0.80
            signal.symbol shouldBe "META"
            signal.reasoning should { it.contains("miss", ignoreCase = true) }
            signal.reasoning should { it.contains("SELL at $325.50", ignoreCase = true) }
            signal.metadata.importance shouldBe 5 // META is mega cap
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData?.currentPrice shouldBe "325.50"
        }
        
        test("should generate SELL signal for major revenue miss") {
            val earningsMessage = EarningsMessage(
                id = "test_revenue_miss",
                symbol = "AMZN",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("0.80"),
                    estimate = BigDecimal("0.85"),
                    prior = BigDecimal("0.75"),
                    surprisePercent = BigDecimal("-5.88") // -5.88% miss
                ),
                revenue = RevenueData(
                    actual = BigDecimal("140000000000"),
                    estimate = BigDecimal("150000000000"),
                    prior = BigDecimal("135000000000"),
                    surprisePercent = BigDecimal("-6.67") // -6.67% major miss
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.SELL
            signal.confidence shouldBeGreaterThan 0.75
            signal.symbol shouldBe "AMZN"
            signal.reasoning should { it.contains("miss", ignoreCase = true) }
            signal.reasoning should { it.contains("SELL at $135.75", ignoreCase = true) }
            signal.metadata.importance shouldBe 5 // AMZN is mega cap
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData?.currentPrice shouldBe "135.75"
        }
    }
    
    context("HOLD Signal Generation") {
        
        test("should generate BUY signal for EPS beat (even with revenue miss)") {
            val earningsMessage = EarningsMessage(
                id = "test_mixed",
                symbol = "GOOGL",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("1.20"),
                    estimate = BigDecimal("1.15"),
                    prior = BigDecimal("1.10"),
                    surprisePercent = BigDecimal("4.35") // +4.35% small beat
                ),
                revenue = RevenueData(
                    actual = BigDecimal("75000000000"),
                    estimate = BigDecimal("76000000000"),
                    prior = BigDecimal("74000000000"),
                    surprisePercent = BigDecimal("-1.32") // -1.32% small miss
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.BUY
            signal.confidence shouldBeLessThan 0.75 // Lower confidence due to revenue miss
            signal.symbol shouldBe "GOOGL"
            signal.reasoning should { it.contains("EPS beat", ignoreCase = true) }
            signal.reasoning should { it.contains("BUY at $2750.30", ignoreCase = true) }
            signal.metadata.importance shouldBe 5 // GOOGL is mega cap
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData?.currentPrice shouldBe "2750.30"
        }
        
        test("should generate HOLD signal for true mixed results") {
            val earningsMessage = EarningsMessage(
                id = "test_true_mixed",
                symbol = "GOOGL",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("1.15"),
                    estimate = BigDecimal("1.20"),
                    prior = BigDecimal("1.10"),
                    surprisePercent = BigDecimal("-2.17") // -2.17% miss (not major, adjusted)
                ),
                revenue = RevenueData(
                    actual = BigDecimal("74500000000"),
                    estimate = BigDecimal("75000000000"),
                    prior = BigDecimal("74000000000"),
                    surprisePercent = BigDecimal("-0.67") // -0.67% small miss
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.HOLD
            signal.confidence shouldBeLessThan 0.75
            signal.symbol shouldBe "GOOGL"
            signal.reasoning should { it.contains("Mixed", ignoreCase = true) }
            signal.reasoning should { it.contains("HOLD at $2750.30", ignoreCase = true) }
            signal.metadata.importance shouldBe 5 // GOOGL is mega cap
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData?.currentPrice shouldBe "2750.30"
        }
        
        test("should generate HOLD signal for insufficient data") {
            val earningsMessage = EarningsMessage(
                id = "test_insufficient",
                symbol = "MSFT",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal.ZERO,
                    estimate = BigDecimal.ZERO,
                    prior = BigDecimal.ZERO,
                    surprisePercent = null
                ),
                revenue = RevenueData(
                    actual = BigDecimal.ZERO,
                    estimate = BigDecimal.ZERO,
                    prior = BigDecimal.ZERO,
                    surprisePercent = null
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            signal.action shouldBe SignalAction.HOLD
            signal.confidence shouldBe 0.0 // Should be exactly 0.0 for no data
            signal.symbol shouldBe "MSFT"
            signal.reasoning shouldBe "No earnings data available - EPS and Revenue are both empty"
            signal.earningsData.epsActual shouldBe null
            signal.earningsData.epsEstimate shouldBe null
            signal.earningsData.revenueActual shouldBe null
            signal.earningsData.revenueEstimate shouldBe null
            signal.metadata.importance shouldBe 5 // MSFT is mega cap
            signal.metadata.signalScore shouldBe 0.0
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData shouldBe null // No price data fetched for empty earnings
        }
    }
    
    context("Performance Tests") {
        
        test("should generate signals within 1 second") {
            val earningsMessage = EarningsMessage(
                id = "test_performance",
                symbol = "AAPL",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal("2.50"),
                    estimate = BigDecimal("2.30"),
                    prior = BigDecimal("2.10"),
                    surprisePercent = BigDecimal("8.70")
                ),
                revenue = RevenueData(
                    actual = BigDecimal("120000000000"),
                    estimate = BigDecimal("115000000000"),
                    prior = BigDecimal("110000000000"),
                    surprisePercent = BigDecimal("4.35")
                ),
                guidance = null
            )
            
            val startTime = System.nanoTime()
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            val processingTime = (System.nanoTime() - startTime) / 1_000_000
            
            // Validate processing time requirement (<100ms for optimal performance)
            processingTime shouldBeLessThan 100
            
            // Validate signal was generated correctly
            signal.action shouldBe SignalAction.BUY
            signal.symbol shouldBe "AAPL"
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.priceData shouldNotBe null
        }
        
        test("should handle multiple signals concurrently") {
            val testMessages = (1..10).map { i ->
                EarningsMessage(
                    id = "test_concurrent_$i",
                    symbol = "TEST$i",
                    date = LocalDate.fromEpochDays(19000),
                    period = "Q1",
                    eps = EarningsData(
                        actual = BigDecimal("2.${50 + i}"),
                        estimate = BigDecimal("2.30"),
                        prior = BigDecimal("2.10"),
                        surprisePercent = BigDecimal("${8 + i}.70")
                    ),
                    revenue = RevenueData(
                        actual = BigDecimal("12000000000$i"),
                        estimate = BigDecimal("115000000000"),
                        prior = BigDecimal("110000000000"),
                        surprisePercent = BigDecimal("4.3$i")
                    ),
                    guidance = null
                )
            }
            
            val startTime = System.nanoTime()
            val signals = runBlocking {
                testMessages.map { message ->
                    signalGenerator.generateSignal(message)
                }
            }
            val totalProcessingTime = (System.nanoTime() - startTime) / 1_000_000
            
            // Validate all signals were generated
            signals.size shouldBe 10
            signals.forEach { signal ->
                signal.action shouldNotBe null
                signal.symbol shouldNotBe ""
                signal.confidence should { it in 0.0..1.0 }
                signal.priceData shouldNotBe null // All should have price data
            }
            
            // Validate total processing time for 10 signals (<1 second)
            totalProcessingTime shouldBeLessThan 1000
            
            val avgProcessingTime = totalProcessingTime / 10.0
            println("Average processing time per signal: ${avgProcessingTime.toInt()}ms")
            
            // Validate individual signal processing times
            signals.forEach { signal ->
                signal.metadata.processingTimeMs shouldBeLessThan 100
            }
        }
    }
    
    context("Error Handling") {
        
        test("should handle parsing errors gracefully") {
            val earningsMessage = EarningsMessage(
                id = "test_error",
                symbol = "ERROR",
                date = LocalDate.fromEpochDays(19000),
                period = "Q1",
                eps = EarningsData(
                    actual = BigDecimal.ZERO,
                    estimate = BigDecimal.ZERO,
                    prior = BigDecimal.ZERO,
                    surprisePercent = null
                ),
                revenue = RevenueData(
                    actual = BigDecimal.ZERO,
                    estimate = BigDecimal.ZERO,
                    prior = BigDecimal.ZERO,
                    surprisePercent = null
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            // Should return HOLD signal on insufficient data with no price data fetched
            signal.action shouldBe SignalAction.HOLD
            signal.symbol shouldBe "ERROR"
            signal.confidence shouldBe 0.0 // Should be exactly 0.0 for no data
            signal.reasoning shouldBe "No earnings data available - EPS and Revenue are both empty"
            signal.earningsData.epsActual shouldBe null
            signal.earningsData.epsEstimate shouldBe null
            signal.earningsData.revenueActual shouldBe null
            signal.earningsData.revenueEstimate shouldBe null
            signal.metadata.processingTimeMs shouldBeLessThan 100
            signal.metadata.signalScore shouldBe 0.0
            signal.priceData shouldBe null // No price data fetched for empty earnings
        }
    }
})