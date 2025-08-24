package com.benzinga.streaming

import com.benzinga.client.BenzingaClient
import com.benzinga.signals.EarningsSignalGenerator
import com.benzinga.signals.SignalAction
import com.benzinga.utils.SignalFormatter
import kotlinx.coroutines.runBlocking
import mu.KotlinLogging
import org.koin.core.component.KoinComponent
import org.koin.core.component.inject

private val logger = KotlinLogging.logger {}

/** Terminal streaming application for continuous real-time data */
class TerminalStreamer : KoinComponent {

    private val benzingaClient: BenzingaClient by inject()
    private val signalGenerator: EarningsSignalGenerator by inject()

    fun streamStocks(commandLineStocks: List<String>?, useMockData: Boolean = false) = runBlocking {
        val stocksDisplay = commandLineStocks?.joinToString(", ") ?: "config defaults"
        
        if (useMockData) {
            println("🎭 Starting mock data streaming for: $stocksDisplay")
            println("📊 Mock Data Mode - No real API connection")
            streamMockData(commandLineStocks ?: listOf("AAPL", "TSLA", "NVDA"))
            return@runBlocking
        }

        println("🚀 Starting real-time stock streaming for: $stocksDisplay")
        println("📊 Live Data Mode - Connecting to Benzinga API")
        println("=".repeat(60))

        try {
            // Pass stocks to client, let it handle config fallback
            val result = benzingaClient.connect(commandLineStocks)

            if (result.isSuccess) {
                println("✅ Connected to Benzinga API")
                println("📡 Streaming real-time data... (Press Ctrl+C to stop)")
                println("-".repeat(60))

                // Stream Calendar Earnings with formatted output
                benzingaClient.subscribeToEarnings().collect { message ->
                    val timestamp = java.time.LocalTime.now().toString().substring(0, 8)
                    val symbol = message.symbol

                    println(
                            "[$timestamp] 📊 $symbol Calendar Earnings (${message.period} ${message.date})"
                    )

                    // Display EPS data
                    val epsSurprise = message.eps.calculateSurprisePercent()
                    val epsIndicator =
                            if (epsSurprise != null && epsSurprise > java.math.BigDecimal.ZERO) "🟢"
                            else "🔴"
                    println(
                            "         $epsIndicator EPS: ${message.eps.actual} vs ${message.eps.estimate} (est) - ${epsSurprise}% surprise"
                    )

                    // Display Revenue data
                    val revenueSurprise = message.revenue.calculateSurprisePercent()
                    val revenueIndicator =
                            if (revenueSurprise != null &&
                                            revenueSurprise > java.math.BigDecimal.ZERO
                            )
                                    "🟢"
                            else "🔴"
                    println(
                            "         $revenueIndicator Revenue: ${message.revenue.actual} vs ${message.revenue.estimate} (est) - ${revenueSurprise}% surprise"
                    )

                    // Generate and display signal if meaningful data is available
                    val signal = signalGenerator.generateSignalOrNull(message)
                    
                    if (signal != null) {
                        // Display compact formatted signal for streaming
                        println(SignalFormatter.formatCompactSignal(signal))

                        val actionEmoji =
                                when (signal.action) {
                                    SignalAction.BUY -> "🟢"
                                    SignalAction.SELL -> "🔴"
                                    SignalAction.HOLD -> "🟡"
                                }

                        println(
                                "         🎯 Signal: $actionEmoji ${signal.action} (${String.format("%.1f", signal.confidence * 100)}%)"
                        )
                        println("         💭 ${signal.reasoning}")

                        // Display price data if available
                        signal.priceData?.let { priceData ->
                            println(
                                    "         💰 Current Price: ${priceData.currentPrice} (${priceData.changePercent})"
                            )
                        }
                    } else {
                        println("         ⚠️  No signal generated - insufficient earnings data")
                    }
                    println()
                }
            } else {
                logger.error { "❌ Failed to connect: ${result.exceptionOrNull()?.message}" }
                println("❌ Failed to connect to Benzinga API: ${result.exceptionOrNull()?.message}")
                println("💡 Use --mock flag to run with mock data for testing")
            }
        } catch (e: Exception) {
            logger.error(e) { "❌ Streaming error: ${e.message}" }
            println("❌ Error: ${e.message}")
            println("💡 Use --mock flag to run with mock data for testing")
        } finally {
            benzingaClient.disconnect()
        }
    }

    private suspend fun streamMockData(stocks: List<String>) {
        println("🎭 Mock Data Stream")
        println("-".repeat(60))

        val mockPrices =
                mapOf(
                        "AAPL" to 185.42,
                        "TSLA" to 242.18,
                        "NVDA" to 875.33,
                        "MSFT" to 378.91,
                        "GOOGL" to 142.56
                )

        repeat(20) { _ ->
            val timestamp = java.time.LocalTime.now().toString().substring(0, 8)
            val stock = stocks.random()
            val basePrice = mockPrices[stock] ?: 100.0
            val change = (Math.random() - 0.5) * 10
            val price = basePrice + change
            val changePercent = (change / basePrice) * 100
            val volume = (Math.random() * 50_000_000).toInt()

            val indicator = if (change > 0) "🟢" else "🔴"
            val changeStr = if (change > 0) "+%.2f".format(change) else "%.2f".format(change)
            val percentStr =
                    if (changePercent > 0) "+%.2f%%".format(changePercent)
                    else "%.2f%%".format(changePercent)

            println(
                    "[$timestamp] $indicator $stock: $%.2f ($changeStr, $percentStr) Vol: %.1fM".format(
                            price,
                            volume / 1_000_000.0
                    )
            )

            kotlinx.coroutines.delay(2000) // 2 second intervals
        }
    }
}