package com.benzinga.signals

import com.benzinga.client.BenzingaClient
import com.benzinga.client.ConnectionHealth
import com.benzinga.client.ConnectionMetrics
import com.benzinga.models.*
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Clock
import kotlinx.datetime.LocalDate
import java.math.BigDecimal
import kotlin.time.Duration

/**
 * Mock BenzingaClient for testing empty earnings data
 */
class MockBenzingaClientForEmptyTest : BenzingaClient {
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
        return Result.success(
            QuoteData(
                symbol = symbol,
                last = BigDecimal("100.00"),
                previousClose = BigDecimal("98.50"),
                changePercent = BigDecimal("1.52"),
                volume = 1000000L,
                tradingHalted = false
            )
        )
    }
}

/**
 * Test for empty earnings data handling
 */
class EmptyEarningsTest : FunSpec({
    
    val mockClient = MockBenzingaClientForEmptyTest()
    val signalGenerator = EarningsSignalGenerator(mockClient)
    
    test("should skip signal generation for empty EPS and Revenue data") {
        val earningsMessage = EarningsMessage(
            id = "test_empty_data",
            symbol = "SFHG",
            date = LocalDate.fromEpochDays(19000),
            period = "FY",
            eps = EarningsData(
                actual = BigDecimal.ZERO,
                estimate = BigDecimal.ZERO,
                prior = BigDecimal("-0.020"),
                surprisePercent = null
            ),
            revenue = RevenueData(
                actual = BigDecimal.ZERO,
                estimate = BigDecimal.ZERO,
                prior = BigDecimal("19678000.000"),
                surprisePercent = null
            ),
            guidance = null
        )
        
        val signal = runBlocking { signalGenerator.generateSignalOrNull(earningsMessage) }
        
        // Should return null when no meaningful data is available
        signal shouldBe null
    }
    
    test("should generate signal when EPS has data but Revenue is empty") {
        val earningsMessage = EarningsMessage(
            id = "test_eps_only",
            symbol = "TEST",
            date = LocalDate.fromEpochDays(19000),
            period = "Q1",
            eps = EarningsData(
                actual = BigDecimal("2.50"),
                estimate = BigDecimal("2.30"),
                prior = BigDecimal("2.10"),
                surprisePercent = BigDecimal("8.70") // +8.7% beat
            ),
            revenue = RevenueData(
                actual = BigDecimal.ZERO,
                estimate = BigDecimal.ZERO,
                prior = BigDecimal.ZERO,
                surprisePercent = null
            ),
            guidance = null
        )
        
        val signal = runBlocking { signalGenerator.generateSignalOrNull(earningsMessage) }
        
        // Should generate BUY signal based on EPS beat
        signal shouldNotBe null
        signal!!.action shouldBe SignalAction.BUY
        signal.symbol shouldBe "TEST"
        // Note: Price data is currently disabled in the implementation
        // signal.priceData?.currentPrice shouldBe "100.00"
    }
    
    test("should generate signal when Revenue has data but EPS is empty") {
        val earningsMessage = EarningsMessage(
            id = "test_revenue_only",
            symbol = "TEST2",
            date = LocalDate.fromEpochDays(19000),
            period = "Q1",
            eps = EarningsData(
                actual = BigDecimal.ZERO,
                estimate = BigDecimal.ZERO,
                prior = BigDecimal.ZERO,
                surprisePercent = null
            ),
            revenue = RevenueData(
                actual = BigDecimal("120000000000"),
                estimate = BigDecimal("115000000000"),
                prior = BigDecimal("110000000000"),
                surprisePercent = BigDecimal("4.35") // +4.35% beat
            ),
            guidance = null
        )
        
        val signal = runBlocking { signalGenerator.generateSignalOrNull(earningsMessage) }
        
        // Should generate HOLD signal (revenue beat alone isn't enough for BUY)
        signal shouldNotBe null
        signal!!.action shouldBe SignalAction.HOLD
        signal.symbol shouldBe "TEST2"
        // Note: Price data is currently disabled in the implementation
        // signal.priceData?.currentPrice shouldBe "100.00"
    }
})