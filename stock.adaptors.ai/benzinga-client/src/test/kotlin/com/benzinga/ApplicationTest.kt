package com.benzinga

import com.benzinga.client.BenzingaClient
import com.benzinga.signals.EarningsSignalGenerator
import com.benzinga.streaming.SampleStreamer
import com.benzinga.streaming.TerminalStreamer
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import kotlinx.coroutines.runBlocking
import org.koin.core.context.startKoin
import org.koin.core.context.stopKoin
import org.koin.dsl.module

/**
 * Unit tests for Application class to verify it's config-agnostic
 */
class ApplicationTest : FunSpec({
    
    test("SampleStreamer should inject BenzingaClient without direct config dependency") {
            // Given
            val mockClient = mockk<BenzingaClient>()
            val mockSignalGenerator = mockk<EarningsSignalGenerator>()
            
            coEvery { mockClient.connect(any()) } returns Result.success(Unit)
            coEvery { mockClient.subscribeToEarnings() } returns kotlinx.coroutines.flow.emptyFlow()
            coEvery { mockClient.disconnect() } returns Result.success(Unit)
            coEvery { mockClient.getMetrics() } returns mockk()
            
            val testModule = module {
                single<BenzingaClient> { mockClient }
                single<EarningsSignalGenerator> { mockSignalGenerator }
            }
            
            startKoin { modules(testModule) }
            
            try {
                // When
                val sampleStreamer = SampleStreamer()
                
                // Then - SampleStreamer should be created without config dependency
                sampleStreamer shouldNotBe null
                
                // Verify that SampleStreamer uses BenzingaClient.connect() without parameters
                runBlocking {
                    sampleStreamer.run(5)
                }
                
                // Verify BenzingaClient.connect() was called (config handled internally)
                coVerify { mockClient.connect(null) }
                
            } finally {
                stopKoin()
            }
        }
        
    test("TerminalStreamer should be config-agnostic and pass stocks to BenzingaClient") {
            // Given
            val mockClient = mockk<BenzingaClient>()
            val mockSignalGenerator = mockk<EarningsSignalGenerator>()
            
            coEvery { mockClient.connect(any()) } returns Result.success(Unit)
            coEvery { mockClient.subscribeToEarnings() } returns kotlinx.coroutines.flow.emptyFlow()
            coEvery { mockClient.disconnect() } returns Result.success(Unit)
            
            val testModule = module {
                single<BenzingaClient> { mockClient }
                single<EarningsSignalGenerator> { mockSignalGenerator }
            }
            
            startKoin { modules(testModule) }
            
            try {
                // When
                val streamer = TerminalStreamer()
                val testStocks = listOf("AAPL", "TSLA")
                
                runBlocking {
                    streamer.streamStocks(testStocks, false)
                }
                
                // Then - TerminalStreamer should pass stocks to BenzingaClient
                coVerify { mockClient.connect(testStocks) }
                
            } finally {
                stopKoin()
            }
        }
        
    test("TerminalStreamer should handle null stocks by letting BenzingaClient use config fallback") {
            // Given
            val mockClient = mockk<BenzingaClient>()
            val mockSignalGenerator = mockk<EarningsSignalGenerator>()
            
            coEvery { mockClient.connect(any()) } returns Result.success(Unit)
            coEvery { mockClient.subscribeToEarnings() } returns kotlinx.coroutines.flow.emptyFlow()
            coEvery { mockClient.disconnect() } returns Result.success(Unit)
            
            val testModule = module {
                single<BenzingaClient> { mockClient }
                single<EarningsSignalGenerator> { mockSignalGenerator }
            }
            
            startKoin { modules(testModule) }
            
            try {
                // When
                val streamer = TerminalStreamer()
                
                runBlocking {
                    streamer.streamStocks(null, false)
                }
                
                // Then - TerminalStreamer should pass null to BenzingaClient (config fallback)
                coVerify { mockClient.connect(null) }
                
            } finally {
                stopKoin()
            }
        }
        
    test("ArgumentParser should parse stream command with stocks") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf("stream", "--stocks=AAPL,TSLA,NVDA")
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.STREAM
            result.stocks shouldBe listOf("AAPL", "TSLA", "NVDA")
        }
        
    test("ArgumentParser should parse stream command without stocks") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf("stream")
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.STREAM
            result.stocks shouldBe null // BenzingaClient will handle config fallback
            result.useMockData shouldBe false
        }
        
    test("ArgumentParser should parse stream command with mock flag") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf("stream", "--mock")
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.STREAM
            result.stocks shouldBe null
            result.useMockData shouldBe true
        }
        
    test("ArgumentParser should parse stream command with stocks and mock") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf("stream", "--stocks=AAPL,TSLA", "--mock")
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.STREAM
            result.stocks shouldBe listOf("AAPL", "TSLA")
            result.useMockData shouldBe true
        }
        
    test("ArgumentParser should parse sample command with count") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf("sample", "--count=5")
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.SAMPLE
            result.sampleCount shouldBe 5
        }
        
    test("ArgumentParser should parse sample command with default count") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf("sample")
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.SAMPLE
            result.sampleCount shouldBe 10
        }
        
    test("ArgumentParser should default to SAMPLE mode") {
            // Given
            val parser = ArgumentParser()
            val args = arrayOf<String>()
            
            // When
            val result = parser.parse(args)
            
            // Then
            result.mode shouldBe AppMode.SAMPLE
            result.stocks shouldBe null
        }
        
    test("EarningsSignalGenerator should be injectable") {
            // Given
            val mockClient = mockk<BenzingaClient>()
            val testModule = module {
                single<BenzingaClient> { mockClient }
                single<com.benzinga.signals.EarningsSignalGenerator> { com.benzinga.signals.EarningsSignalGenerator(get<BenzingaClient>()) }
            }
            
            startKoin { modules(testModule) }
            
            try {
                // When
                val sampleStreamer = SampleStreamer()
                val streamer = TerminalStreamer()
                
                // Then - Both classes should be created successfully with injected dependencies
                sampleStreamer shouldNotBe null
                streamer shouldNotBe null
                
            } finally {
                stopKoin()
            }
        }
})