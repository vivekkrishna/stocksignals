import com.benzinga.signals.EarningsSignalGenerator
import com.benzinga.models.*
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.LocalDate
import java.math.BigDecimal

// Mock client for testing
class TestBenzingaClient : com.benzinga.client.BenzingaClient {
    override suspend fun connect(focusStocks: List<String>?) = Result.success(Unit)
    override suspend fun disconnect() = Result.success(Unit)
    override fun subscribeToNews() = kotlinx.coroutines.flow.emptyFlow<NewsMessage>()
    override fun subscribeToEarnings() = kotlinx.coroutines.flow.emptyFlow<EarningsMessage>()
    override suspend fun fetchEarningsCalendar(symbols: List<String>, dateFrom: LocalDate) = Result.success(emptyList<CalendarEvent>())
    override fun getConnectionHealth() = com.benzinga.client.ConnectionHealth(true, true, true, kotlinx.datetime.Clock.System.now())
    override fun getMetrics() = com.benzinga.client.ConnectionMetrics(1, 0, 0, 0, 0.0, kotlin.time.Duration.ZERO, "mock")
    override suspend fun fetchGuidanceData(symbols: List<String>, dateFrom: kotlinx.datetime.LocalDate?, dateTo: kotlinx.datetime.LocalDate?, importance: Int?, pageSize: Int) = Result.success(emptyList<CalendarGuidanceData>())
    override suspend fun getStocksScheduledForEarnings(date: kotlinx.datetime.LocalDate) = Result.success(emptyList<String>())
    override suspend fun getCurrentPrice(symbol: String) = Result.success(QuoteData(symbol = symbol, last = BigDecimal("100.00")))
}

fun main() {
    val client = TestBenzingaClient()
    val generator = EarningsSignalGenerator(client)
    
    // Test empty earnings data
    val emptyEarnings = EarningsMessage(
        id = "test",
        symbol = "SFHG",
        date = LocalDate.fromEpochDays(19000),
        period = "FY",
        eps = EarningsData(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO),
        revenue = RevenueData(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO)
    )
    
    runBlocking {
        // Test regular method - should return HOLD signal
        val regularSignal = generator.generateSignal(emptyEarnings)
        println("Regular method: ${regularSignal.action} (confidence: ${regularSignal.confidence})")
        println("Reasoning: ${regularSignal.reasoning}")
        
        // Test new optional method - should return null
        val optionalSignal = generator.generateSignalOrNull(emptyEarnings)
        println("Optional method: ${optionalSignal?.action ?: "null"}")
        
        // Test with real earnings data
        val realEarnings = EarningsMessage(
            id = "test2",
            symbol = "AAPL",
            date = LocalDate.fromEpochDays(19000),
            period = "Q1",
            eps = EarningsData(BigDecimal("2.50"), BigDecimal("2.30"), BigDecimal("2.10")),
            revenue = RevenueData(BigDecimal("120000000000"), BigDecimal("115000000000"), BigDecimal("110000000000"))
        )
        
        val realSignal = generator.generateSignalOrNull(realEarnings)
        println("Real earnings: ${realSignal?.action} (confidence: ${realSignal?.confidence})")
    }
}