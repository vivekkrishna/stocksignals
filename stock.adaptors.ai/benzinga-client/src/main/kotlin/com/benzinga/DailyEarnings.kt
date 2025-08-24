package com.benzinga

import com.benzinga.client.BenzingaClient
import com.benzinga.streaming.TerminalStreamer
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Clock
import kotlinx.datetime.TimeZone
import kotlinx.datetime.todayIn
import mu.KotlinLogging
import org.koin.core.component.KoinComponent
import org.koin.core.component.inject
import java.io.File
import java.io.PrintStream
import java.time.LocalDate
import java.time.format.DateTimeFormatter

private val logger = KotlinLogging.logger {}

/**
 * Daily Earnings Launcher
 * 
 * This class fetches today's earnings stocks and starts TerminalStreamer with those stocks.
 * Output is redirected to daily-earnings-data/earnings_YYYY-MM-DD.log
 * 
 * If getStocksScheduledForEarnings fails, TerminalStreamer starts with empty list (uses config.focusStocks)
 */
class DailyEarnings : KoinComponent {
    
    private val benzingaClient: BenzingaClient by inject()
    private val terminalStreamer: TerminalStreamer by inject()
    
    fun launch() = runBlocking {
        val today = Clock.System.todayIn(TimeZone.currentSystemDefault())
        val todayFormatted = today.toString() // YYYY-MM-DD format
        
        logger.info { "🌅 Starting Daily Earnings Launcher for $todayFormatted" }
        println("🌅 Daily Earnings Launcher - $todayFormatted")
        println("=" .repeat(60))
        
        // Create log file path
        val logFileName = "earnings_${todayFormatted}.log"
        val logFile = File("daily-earnings-data/$logFileName")
        
        // Ensure directory exists
        logFile.parentFile.mkdirs()
        
        logger.info { "📝 Log file: ${logFile.absolutePath}" }
        println("📝 Log file: ${logFile.absolutePath}")
        
        try {
            // Attempt to get today's earnings stocks
            logger.info { "📊 Fetching stocks scheduled for earnings on $todayFormatted" }
            println("📊 Fetching stocks scheduled for earnings on $todayFormatted...")
            
            val earningsStocksResult = benzingaClient.getStocksScheduledForEarnings(today)
            
            val stocksToStream = if (earningsStocksResult.isSuccess) {
                val earningsStocks = earningsStocksResult.getOrNull() ?: emptyList()
                
                if (earningsStocks.isNotEmpty()) {
                    logger.info { "✅ Found ${earningsStocks.size} stocks with earnings today: ${earningsStocks.joinToString(", ")}" }
                    println("✅ Found ${earningsStocks.size} stocks with earnings today: ${earningsStocks.joinToString(", ")}")
                    earningsStocks
                } else {
                    logger.info { "ℹ️ No stocks found with earnings today, will use config.focusStocks" }
                    println("ℹ️ No stocks found with earnings today, will use config.focusStocks")
                    emptyList()
                }
            } else {
                val error = earningsStocksResult.exceptionOrNull()
                logger.warn(error) { "⚠️ Failed to fetch earnings stocks: ${error?.message}" }
                println("⚠️ Failed to fetch earnings stocks: ${error?.message}")
                println("🔄 Falling back to config.focusStocks")
                emptyList()
            }
            
            // Redirect output to log file
            val originalOut = System.out
            val logPrintStream = PrintStream(logFile)
            
            try {
                System.setOut(logPrintStream)
                
                // Add header to log file
                println("Daily Earnings Stream - $todayFormatted")
                println("Started at: ${java.time.LocalDateTime.now()}")
                println("Stocks: ${if (stocksToStream.isNotEmpty()) stocksToStream.joinToString(", ") else "config.focusStocks"}")
                println("=" .repeat(60))
                
                // Start terminal streamer with earnings stocks (or empty list for config fallback)
                logger.info { "🚀 Starting TerminalStreamer with ${if (stocksToStream.isNotEmpty()) "earnings stocks" else "config defaults"}" }
                terminalStreamer.streamStocks(stocksToStream.ifEmpty { null })
                
            } finally {
                // Restore original output
                System.setOut(originalOut)
                logPrintStream.close()
            }
            
        } catch (e: Exception) {
            logger.error(e) { "❌ Daily earnings launcher failed: ${e.message}" }
            println("❌ Daily earnings launcher failed: ${e.message}")
            
            // Still try to start with config defaults
            try {
                logger.info { "🔄 Attempting to start with config defaults" }
                println("🔄 Attempting to start with config defaults...")
                
                val originalOut = System.out
                val logPrintStream = PrintStream(logFile)
                
                try {
                    System.setOut(logPrintStream)
                    
                    println("Daily Earnings Stream - $todayFormatted (Fallback Mode)")
                    println("Started at: ${java.time.LocalDateTime.now()}")
                    println("Error: ${e.message}")
                    println("Using config.focusStocks as fallback")
                    println("=" .repeat(60))
                    
                    terminalStreamer.streamStocks(null) // null triggers config.focusStocks
                    
                } finally {
                    System.setOut(originalOut)
                    logPrintStream.close()
                }
                
            } catch (fallbackError: Exception) {
                logger.error(fallbackError) { "❌ Fallback also failed: ${fallbackError.message}" }
                println("❌ Fallback also failed: ${fallbackError.message}")
            }
        }
    }
}

/**
 * Main function for standalone execution
 */
fun main() {
    // Initialize Koin DI
    org.koin.core.context.startKoin {
        modules(com.benzinga.di.benzingaModule)
    }
    
    try {
        val dailyEarnings = DailyEarnings()
        dailyEarnings.launch()
    } catch (e: Exception) {
        println("❌ Failed to start Daily Earnings Launcher: ${e.message}")
        kotlin.system.exitProcess(1)
    }
}