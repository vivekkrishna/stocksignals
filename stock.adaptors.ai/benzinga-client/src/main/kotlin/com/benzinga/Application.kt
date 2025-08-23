package com.benzinga

import com.benzinga.client.BenzingaClient
import com.benzinga.utils.SignalFormatter
import kotlinx.coroutines.flow.take
import kotlinx.coroutines.runBlocking
import mu.KotlinLogging
import org.koin.core.component.KoinComponent
import org.koin.core.component.inject
import org.koin.core.context.startKoin

private val logger = KotlinLogging.logger {}

/** Main application entry point for Benzinga Kotlin client */
class Application : KoinComponent {

    private val benzingaClient: BenzingaClient by inject()

    fun run() = runBlocking {
        logger.info { "🚀 Starting Benzinga Kotlin Client..." }

        try {
            // Connect to Benzinga streams
            val focusStocks = listOf("AAPL", "TSLA", "NVDA")
            val result = benzingaClient.connect(focusStocks)

            if (result.isSuccess) {
                logger.info {
                    "✅ Connected to Benzinga streams for stocks: ${focusStocks.joinToString(",")}"
                }

                // Subscribe to Calendar Earnings messages only
                logger.info { "📊 Subscribing to Calendar Earnings WebSocket stream..." }
                logger.info { "🔗 URL: wss://api.benzinga.com/api/v2.1/calendar/earnings/stream" }

                benzingaClient
                        .subscribeToEarnings()
                        .take(10) // Take first 10 messages for demo
                        .collect { message ->
                            logger.info {
                                "💰 Calendar Earnings: ${message.symbol} (${message.period} ${message.date}) - " +
                                        "EPS: ${message.eps.actual} vs ${message.eps.estimate} " +
                                        "(${message.eps.calculateSurprisePercent()}% surprise), " +
                                        "Revenue: ${message.revenue.actual} vs ${message.revenue.estimate} " +
                                        "(${message.revenue.calculateSurprisePercent()}% surprise)"
                            }

                            // Generate instant signal
                            val signalGenerator =
                                    com.benzinga.signals.EarningsSignalGenerator(benzingaClient)
                            val signal = signalGenerator.generateSignal(message)

                            // Display beautiful formatted signal
                            println(
                                    "\n" +
                                            SignalFormatter.formatSignal(
                                                    signal,
                                                    includeTimestamp = true
                                            )
                            )

                            val actionEmoji =
                                    when (signal.action) {
                                        com.benzinga.signals.SignalAction.BUY -> "🟢"
                                        com.benzinga.signals.SignalAction.SELL -> "🔴"
                                        com.benzinga.signals.SignalAction.HOLD -> "🟡"
                                    }

                            logger.info {
                                "🎯 Generated Signal: $actionEmoji ${signal.action} " +
                                        "(${String.format("%.1f", signal.confidence * 100)}% confidence) - ${signal.reasoning}"
                            }

                            // Log price data if available
                            signal.priceData?.let { priceData ->
                                logger.info {
                                    "💰 Current Price: $${priceData.currentPrice} (${priceData.changePercent})"
                                }
                            }
                        }

                // Display connection metrics
                val metrics = benzingaClient.getMetrics()
                logger.info { "📊 Connection Metrics: $metrics" }
            } else {
                logger.error {
                    "❌ Failed to connect to Benzinga streams: ${result.exceptionOrNull()?.message}"
                }
            }
        } catch (e: Exception) {
            logger.error(e) { "💥 Application error" }
        } finally {
            // Cleanup
            benzingaClient.disconnect()
            logger.info { "👋 Benzinga client disconnected" }
        }
    }
}

/** Terminal streaming application for Milestone 1.1 */
class TerminalStreamer : KoinComponent {

    private val benzingaClient: BenzingaClient by inject()

    fun streamStocks(stocks: List<String>) = runBlocking {
        println("🚀 Starting real-time stock streaming for: ${stocks.joinToString(", ")}")
        println("📊 Milestone 1.1: Terminal Stock Streaming")
        println("=".repeat(60))

        try {
            val result = benzingaClient.connect(stocks)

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

                    // Generate and display signal
                    val signalGenerator =
                            com.benzinga.signals.EarningsSignalGenerator(benzingaClient)
                    val signal = signalGenerator.generateSignal(message)

                    // Display compact formatted signal for streaming
                    println(SignalFormatter.formatCompactSignal(signal))

                    val actionEmoji =
                            when (signal.action) {
                                com.benzinga.signals.SignalAction.BUY -> "🟢"
                                com.benzinga.signals.SignalAction.SELL -> "🔴"
                                com.benzinga.signals.SignalAction.HOLD -> "🟡"
                            }

                    println(
                            "         🎯 Signal: $actionEmoji ${signal.action} (${String.format("%.1f", signal.confidence * 100)}%)"
                    )
                    println("         💭 ${signal.reasoning}")

                    // Display price data if available
                    signal.priceData?.let { priceData ->
                        println(
                                "         💰 Current Price: $${priceData.currentPrice} (${priceData.changePercent})"
                        )
                    }
                    println()
                }
            } else {
                println("❌ Failed to connect: ${result.exceptionOrNull()?.message}")
                println("💡 Using mock data for demonstration...")
                streamMockData(stocks)
            }
        } catch (e: Exception) {
            println("❌ Error: ${e.message}")
            println("💡 Using mock data for demonstration...")
            streamMockData(stocks)
        } finally {
            benzingaClient.disconnect()
        }
    }

    private suspend fun streamMockData(stocks: List<String>) {
        println("🎭 Mock Data Stream (for demonstration)")
        println("-".repeat(60))

        val mockPrices =
                mapOf(
                        "AAPL" to 185.42,
                        "TSLA" to 242.18,
                        "NVDA" to 875.33,
                        "MSFT" to 378.91,
                        "GOOGL" to 142.56
                )

        repeat(20) { i ->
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

/** Main function with command line argument support */
fun main(args: Array<String>) {
    // Initialize Koin DI
    startKoin { 
        modules(com.benzinga.di.benzingaModule) 
    }

    // Parse command line arguments
    if (args.isNotEmpty() && args[0] == "stream") {
        val stocks =
                if (args.size > 1 && args[1].startsWith("--stocks=")) {
                    args[1].substringAfter("--stocks=").split(",").map { it.trim() }
                } else {
                    listOf("AAPL", "TSLA", "NVDA", "MSFT", "GOOGL") // Default focus stocks
                }

        // Check for API key (optional for demo)
        val apiKey = System.getenv("BENZINGA_API_KEY")
        if (apiKey.isNullOrBlank()) {
            println("⚠️  No BENZINGA_API_KEY found - will use mock data")
            println("💡 For real data: export BENZINGA_API_KEY=\"your-api-key-here\"")
            println()
        }

        // Run terminal streamer
        val streamer = TerminalStreamer()
        streamer.streamStocks(stocks)
    } else {
        // Original application behavior
        val apiKey = System.getenv("BENZINGA_API_KEY")
        if (apiKey.isNullOrBlank()) {
            println("❌ BENZINGA_API_KEY environment variable is required")
            println("💡 Set your API key: export BENZINGA_API_KEY=\"your-api-key-here\"")
            return
        }

        val app = Application()
        app.run()
    }
}
