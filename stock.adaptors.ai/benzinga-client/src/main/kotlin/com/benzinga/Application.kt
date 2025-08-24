package com.benzinga

import com.benzinga.streaming.SampleStreamer
import com.benzinga.streaming.TerminalStreamer
import mu.KotlinLogging
import org.koin.core.context.startKoin

private val logger = KotlinLogging.logger {}

/** Clean argument parser - no config dependency */
class ArgumentParser {
    fun parse(args: Array<String>): ParsedArguments {
        // Show help if requested
        if (args.contains("--help") || args.contains("-h")) {
            showUsage()
            kotlin.system.exitProcess(0)
        }

        return when {
            args.isNotEmpty() && args[0] == "stream" -> {
                var stocks: List<String>? = null
                var useMockData = false

                // Parse additional arguments
                for (i in 1 until args.size) {
                    when {
                        args[i].startsWith("--stocks=") -> {
                            stocks =
                                    args[i].substringAfter("--stocks=").split(",").map { it.trim() }
                        }
                        args[i] == "--mock" -> {
                            useMockData = true
                        }
                    }
                }

                ParsedArguments(AppMode.STREAM, stocks, useMockData = useMockData)
            }
            args.isNotEmpty() && args[0] == "sample" -> {
                var sampleCount = 10 // default

                // Parse sample count
                for (i in 1 until args.size) {
                    when {
                        args[i].startsWith("--count=") -> {
                            sampleCount = args[i].substringAfter("--count=").toIntOrNull() ?: 10
                        }
                    }
                }

                ParsedArguments(AppMode.SAMPLE, sampleCount = sampleCount)
            }
            else -> ParsedArguments(AppMode.SAMPLE, sampleCount = 10) // default to sample mode
        }
    }

    private fun showUsage() {
        println(
                """
            🚀 Benzinga Kotlin Client
            
            Usage:
              ./app [command] [options]
            
            Commands:
              sample [--count=N]           Sample N messages and exit (default: 10)
              stream [--stocks=A,B,C] [--mock]  Stream continuously
            
            Options:
              --count=N                    Number of messages to sample (default: 10)
              --stocks=SYMBOL1,SYMBOL2     Specific stocks to stream (optional)
              --mock                       Use mock data instead of real API
              --help, -h                   Show this help message
            
            Examples:
              ./app                        # Sample 10 messages (default)
              ./app sample --count=5       # Sample 5 messages
              ./app stream                 # Stream continuously with config stocks
              ./app stream --stocks=AAPL,TSLA  # Stream specific stocks
              ./app stream --mock          # Stream with mock data
              ./app stream --stocks=NVDA --mock  # Stream NVDA with mock data
        """.trimIndent()
        )
    }
}

data class ParsedArguments(
        val mode: AppMode,
        val stocks: List<String>? = null,
        val useMockData: Boolean = false,
        val sampleCount: Int = 10
)

enum class AppMode {
    SAMPLE,
    STREAM
}

/** Main function with command line argument support */
fun main(args: Array<String>) {
    // Initialize Koin DI - config validation happens internally
    try {
        startKoin { modules(com.benzinga.di.benzingaModule) }
        logger.info { "✅ Dependency injection initialized successfully" }
    } catch (e: Exception) {
        logger.error(e) { "❌ Failed to initialize application: ${e.message}" }
        kotlin.system.exitProcess(1)
    }

    // Simple argument parsing - no config dependency
    val argumentParser = ArgumentParser()
    val parsedArgs = argumentParser.parse(args)

    when (parsedArgs.mode) {
        AppMode.STREAM -> {
            val streamer = TerminalStreamer()
            streamer.streamStocks(parsedArgs.stocks, parsedArgs.useMockData)
        }
        AppMode.SAMPLE -> {
            val sampleStreamer = SampleStreamer()
            sampleStreamer.run(parsedArgs.sampleCount)
        }
    }
}
