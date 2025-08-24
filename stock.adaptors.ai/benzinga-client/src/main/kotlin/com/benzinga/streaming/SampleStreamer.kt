package com.benzinga.streaming

import com.benzinga.client.BenzingaClient
import com.benzinga.signals.EarningsSignalGenerator
import com.benzinga.signals.SignalAction
import com.benzinga.utils.SignalFormatter
import kotlinx.coroutines.flow.take
import kotlinx.coroutines.runBlocking
import mu.KotlinLogging
import org.koin.core.component.KoinComponent
import org.koin.core.component.inject

private val logger = KotlinLogging.logger {}

/** Sample streaming application that takes a limited number of messages for testing/demo */
class SampleStreamer : KoinComponent {

    private val benzingaClient: BenzingaClient by inject()
    private val signalGenerator: EarningsSignalGenerator by inject()

    fun run(sampleCount: Int = 10) = runBlocking {
        logger.info { "🚀 Starting Benzinga Sample Streamer (${sampleCount} messages)..." }

        try {
            // BenzingaClient handles all config internally
            val result = benzingaClient.connect()

            if (result.isSuccess) {
                logger.info { "✅ Connected to Benzinga streams" }

                // Subscribe to Calendar Earnings messages only
                logger.info { "📊 Subscribing to Calendar Earnings WebSocket stream..." }
                logger.info { "🔗 URL: wss://api.benzinga.com/api/v2.1/calendar/earnings/stream" }

                benzingaClient
                        .subscribeToEarnings()
                        .take(sampleCount) // Take specified number of messages
                        .collect { message ->
                            logger.info {
                                "💰 Calendar Earnings: ${message.symbol} (${message.period} ${message.date}) - " +
                                        "EPS: ${message.eps.actual} vs ${message.eps.estimate} " +
                                        "(${message.eps.calculateSurprisePercent()}% surprise), " +
                                        "Revenue: ${message.revenue.actual} vs ${message.revenue.estimate} " +
                                        "(${message.revenue.calculateSurprisePercent()}% surprise)"
                            }

                            // Generate instant signal if meaningful data is available
                            val signal = signalGenerator.generateSignalOrNull(message)

                            if (signal != null) {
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
                                            SignalAction.BUY -> "🟢"
                                            SignalAction.SELL -> "🔴"
                                            SignalAction.HOLD -> "🟡"
                                        }

                                logger.info {
                                    "🎯 Generated Signal: $actionEmoji ${signal.action} " +
                                            "(${String.format("%.1f", signal.confidence * 100)}% confidence) - ${signal.reasoning}"
                                }

                                // Log price data if available
                                signal.priceData?.let { priceData ->
                                    logger.info {
                                        "💰 Current Price: ${priceData.currentPrice} (${priceData.changePercent})"
                                    }
                                }
                            } else {
                                logger.info { "⚠️  No signal generated for ${message.symbol} - insufficient earnings data" }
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