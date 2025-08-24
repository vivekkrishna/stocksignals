package com.benzinga

import com.benzinga.di.benzingaModule
import com.benzinga.streaming.SampleStreamer
import com.benzinga.streaming.TerminalStreamer
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import kotlinx.coroutines.runBlocking
import org.koin.core.context.startKoin
import org.koin.core.context.stopKoin
import org.koin.test.KoinTest
import org.koin.test.inject

/**
 * Integration tests for Application class - tests real dependency injection and execution
 */
class ApplicationIntegrationTest : FunSpec(), KoinTest {
    
    init {
        beforeSpec {
            startKoin {
                modules(benzingaModule)
            }
        }
        
        afterSpec {
            stopKoin()
        }
        
        test("SampleStreamer should initialize successfully with DI") {
            val sampleStreamer = SampleStreamer()
            
            sampleStreamer shouldNotBe null
            println("✅ SampleStreamer initialized successfully with dependency injection")
        }
        
        test("TerminalStreamer should initialize successfully with DI") {
            val streamer = TerminalStreamer()
            
            streamer shouldNotBe null
            println("✅ TerminalStreamer initialized successfully with dependency injection")
        }
        
        test("ArgumentParser should parse various command line arguments") {
            val parser = ArgumentParser()
            
            val emptyResult = parser.parse(arrayOf())
            emptyResult.mode shouldBe AppMode.SAMPLE
            emptyResult.stocks shouldBe null
            
            val streamResult = parser.parse(arrayOf("stream"))
            streamResult.mode shouldBe AppMode.STREAM
            streamResult.stocks shouldBe null
            
            val streamWithStocksResult = parser.parse(arrayOf("stream", "--stocks=AAPL,MSFT,GOOGL"))
            streamWithStocksResult.mode shouldBe AppMode.STREAM
            streamWithStocksResult.stocks shouldBe listOf("AAPL", "MSFT", "GOOGL")
            
            println("✅ ArgumentParser successfully parsed all argument combinations")
        }
        
        test("EarningsSignalGenerator should be injectable") {
            val signalGenerator: com.benzinga.signals.EarningsSignalGenerator by inject()
            
            signalGenerator shouldNotBe null
            println("✅ EarningsSignalGenerator successfully injected via DI")
        }
        
        test("All dependencies should be resolvable") {
            val benzingaClient: com.benzinga.client.BenzingaClient by inject()
            val config: com.benzinga.config.BenzingaConfig by inject()
            val signalGenerator: com.benzinga.signals.EarningsSignalGenerator by inject()
            
            benzingaClient shouldNotBe null
            config shouldNotBe null
            signalGenerator shouldNotBe null
            
            println("✅ All major dependencies successfully resolved:")
            println("   - BenzingaClient: ${benzingaClient::class.simpleName}")
            println("   - BenzingaConfig: API key configured = ${config.apiKey.isNotBlank()}")
            println("   - EarningsSignalGenerator: ${signalGenerator::class.simpleName}")
        }
    }
}