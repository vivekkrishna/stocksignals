package com.benzinga.signals

import com.benzinga.client.BenzingaClient
import com.benzinga.client.ConnectionHealth
import com.benzinga.client.ConnectionMetrics
import com.benzinga.models.*
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import io.kotest.matchers.should
import io.kotest.matchers.comparables.shouldBeGreaterThan
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Clock
import kotlinx.datetime.LocalDate
import java.math.BigDecimal
import kotlin.time.Duration

/**
 * Mock BenzingaClient for testing negative EPS scenarios
 */
class MockBenzingaClientForNegativeEps : BenzingaClient {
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
    
    override suspend fun getCurrentPrice(symbol: String): Result<QuoteData> {
        return Result.success(
            QuoteData(
                symbol = symbol,
                last = BigDecimal("100.00"),
                previousClose = BigDecimal("98.00"),
                changePercent = BigDecimal("2.04"),
                volume = 1000000L,
                tradingHalted = false
            )
        )
    }
    
    override suspend fun getStocksScheduledForEarnings(date: kotlinx.datetime.LocalDate): Result<List<String>> = Result.success(emptyList())
}

/**
 * Test cases for negative EPS scenarios to ensure proper signal generation
 */
class NegativeEpsTest : FunSpec({
    
    val mockClient = MockBenzingaClientForNegativeEps()
    val signalGenerator = EarningsSignalGenerator(mockClient)
    
    context("Negative EPS Scenarios") {
        
        test("should generate SELL signal for worse-than-expected loss (NRXP case)") {
            // NRXP case: actual -0.98 vs estimate -0.23 (much worse loss)
            val earningsMessage = EarningsMessage(
                id = "test_nrxp_case",
                symbol = "NRXP",
                date = LocalDate.fromEpochDays(19000),
                period = "Q2",
                eps = EarningsData(
                    actual = BigDecimal("-0.98"),
                    estimate = BigDecimal("-0.23"),
                    prior = BigDecimal("-0.15"),
                    surprisePercent = BigDecimal("326.1") // Misleading positive percentage
                ),
                revenue = RevenueData(
                    actual = BigDecimal.ZERO,
                    estimate = BigDecimal.ZERO,
                    prior = BigDecimal.ZERO,
                    surprisePercent = BigDecimal.ZERO
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            // Should be SELL because company lost much more than expected
            signal.action shouldBe SignalAction.SELL
            signal.reasoning should { it.contains("miss", ignoreCase = true) }
            signal.reasoning should { it.contains("SELL", ignoreCase = true) }
        }
        
        test("should generate BUY signal for better-than-expected loss") {
            // Company lost less than expected: actual -0.10 vs estimate -0.50
            val earningsMessage = EarningsMessage(
                id = "test_better_loss",
                symbol = "TEST",
                date = LocalDate.fromEpochDays(19000),
                period = "Q2",
                eps = EarningsData(
                    actual = BigDecimal("-0.10"),
                    estimate = BigDecimal("-0.50"),
                    prior = BigDecimal("-0.60"),
                    surprisePercent = BigDecimal("80.0") // Lost 80% less than expected
                ),
                revenue = RevenueData(
                    actual = BigDecimal("1000000"),
                    estimate = BigDecimal("900000"),
                    prior = BigDecimal("800000"),
                    surprisePercent = BigDecimal("11.1")
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            // Should be BUY because company performed better than expected (less loss)
            signal.action shouldBe SignalAction.BUY
            signal.reasoning should { it.contains("beat", ignoreCase = true) }
        }
        
        test("should generate BUY signal for profit vs expected loss") {
            // Company made profit when loss was expected: actual +0.15 vs estimate -0.10
            val earningsMessage = EarningsMessage(
                id = "test_profit_vs_loss",
                symbol = "SURPRISE",
                date = LocalDate.fromEpochDays(19000),
                period = "Q2",
                eps = EarningsData(
                    actual = BigDecimal("0.15"),
                    estimate = BigDecimal("-0.10"),
                    prior = BigDecimal("-0.20"),
                    surprisePercent = BigDecimal("250.0") // Massive positive surprise
                ),
                revenue = RevenueData(
                    actual = BigDecimal("5000000"),
                    estimate = BigDecimal("4000000"),
                    prior = BigDecimal("3500000"),
                    surprisePercent = BigDecimal("25.0")
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            // Should be strong BUY - profit when loss expected
            signal.action shouldBe SignalAction.BUY
            signal.confidence should { it > 0.8 }
            signal.reasoning should { it.contains("beat", ignoreCase = true) }
        }
        
        test("should generate SELL signal for loss vs expected profit") {
            // Company lost money when profit was expected: actual -0.25 vs estimate +0.15
            val earningsMessage = EarningsMessage(
                id = "test_loss_vs_profit",
                symbol = "DISASTER",
                date = LocalDate.fromEpochDays(19000),
                period = "Q2",
                eps = EarningsData(
                    actual = BigDecimal("-0.25"),
                    estimate = BigDecimal("0.15"),
                    prior = BigDecimal("0.10"),
                    surprisePercent = BigDecimal("-266.7") // Massive negative surprise
                ),
                revenue = RevenueData(
                    actual = BigDecimal("2000000"),
                    estimate = BigDecimal("3000000"),
                    prior = BigDecimal("2800000"),
                    surprisePercent = BigDecimal("-33.3")
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            // Should be strong SELL - loss when profit expected
            signal.action shouldBe SignalAction.SELL
            signal.confidence should { it > 0.7 }
            signal.reasoning should { it.contains("miss", ignoreCase = true) }
        }
        
        test("should handle equal negative values correctly") {
            // Both actual and estimate are the same negative value
            val earningsMessage = EarningsMessage(
                id = "test_equal_negative",
                symbol = "EQUAL",
                date = LocalDate.fromEpochDays(19000),
                period = "Q2",
                eps = EarningsData(
                    actual = BigDecimal("-0.30"),
                    estimate = BigDecimal("-0.30"),
                    prior = BigDecimal("-0.25"),
                    surprisePercent = BigDecimal("0.0") // No surprise
                ),
                revenue = RevenueData(
                    actual = BigDecimal("1000000"),
                    estimate = BigDecimal("1000000"),
                    prior = BigDecimal("950000"),
                    surprisePercent = BigDecimal("0.0")
                ),
                guidance = null
            )
            
            val signal = runBlocking { signalGenerator.generateSignal(earningsMessage) }
            
            // Should be HOLD - met expectations exactly
            signal.action shouldBe SignalAction.HOLD
            signal.reasoning should { it.contains("Mixed", ignoreCase = true) }
        }
    }
})