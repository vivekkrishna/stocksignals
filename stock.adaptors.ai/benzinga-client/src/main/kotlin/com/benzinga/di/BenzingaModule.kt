package com.benzinga.di

import com.benzinga.client.BenzingaClient
import com.benzinga.client.BenzingaClientImpl
import com.benzinga.config.BenzingaConfig
import com.benzinga.config.ConfigLoader
import com.benzinga.signals.EarningsSignalGenerator
import io.ktor.client.*
import io.ktor.client.engine.cio.*
import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.client.plugins.logging.*
import io.ktor.client.plugins.websocket.*
import io.ktor.serialization.kotlinx.json.*
import kotlinx.serialization.json.Json
import org.koin.dsl.module

/**
 * Koin dependency injection module for Benzinga client
 */
val benzingaModule = module {
    
    // HTTP Client configuration
    single<HttpClient> {
        HttpClient(CIO) {
            install(WebSockets) {
                pingInterval = 30_000
                maxFrameSize = Long.MAX_VALUE
            }
            
            // Only install ContentNegotiation for HTTP requests, not WebSocket
            install(ContentNegotiation) {
                json(Json {
                    ignoreUnknownKeys = true
                    isLenient = true
                    prettyPrint = false
                    encodeDefaults = true
                })
            }
            
            install(Logging) {
                level = when (System.getenv("LOG_LEVEL")?.uppercase()) {
                    "DEBUG" -> LogLevel.ALL
                    "INFO" -> LogLevel.INFO
                    "WARN" -> LogLevel.HEADERS
                    "ERROR" -> LogLevel.NONE
                    else -> LogLevel.INFO
                }
            }
            
            // Configure expectSuccess to handle 401 errors gracefully
            expectSuccess = false
        }
    }
    
    // Configuration
    single<ConfigLoader> { ConfigLoader() }
    
    single<BenzingaConfig> {
        val configLoader = get<ConfigLoader>()
        
        // Try to load from YAML first, fallback to environment
        try {
            val configPath = System.getenv("BENZINGA_CONFIG_PATH") ?: "src/main/resources/benzinga-config.yaml"
            runCatching { 
                kotlinx.coroutines.runBlocking { 
                    configLoader.loadFromYaml(configPath) 
                }
            }.getOrElse {
                configLoader.loadFromEnvironment()
            }
        } catch (e: Exception) {
            configLoader.loadFromEnvironment()
        }
    }
    
    // Main client
    single<BenzingaClient> { 
        BenzingaClientImpl(
            httpClient = get(),
            config = get()
        )
    }
    
    // Signal generator as injectable dependency
    single<EarningsSignalGenerator> {
        EarningsSignalGenerator(get<BenzingaClient>())
    }
    
    // Terminal streamer as injectable dependency
    single<com.benzinga.streaming.TerminalStreamer> {
        com.benzinga.streaming.TerminalStreamer()
    }
    
    // Daily earnings launcher as injectable dependency
    single<com.benzinga.DailyEarnings> {
        com.benzinga.DailyEarnings()
    }
}