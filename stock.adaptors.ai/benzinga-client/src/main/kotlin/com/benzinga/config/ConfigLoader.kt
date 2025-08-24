package com.benzinga.config

import com.charleskorn.kaml.Yaml
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import mu.KotlinLogging
import java.io.File

private val logger = KotlinLogging.logger {}

/**
 * Configuration loader for Benzinga client
 */
class ConfigLoader {
    
    /**
     * Load configuration from YAML file
     */
    suspend fun loadFromYaml(path: String): BenzingaConfig = withContext(Dispatchers.IO) {
        try {
            val configFile = File(path)
            if (!configFile.exists()) {
                logger.warn { "Config file not found at $path, using defaults" }
                return@withContext createDefaultConfig()
            }
            
            val yamlContent = configFile.readText()
            val config = Yaml.default.decodeFromString(BenzingaConfig.serializer(), yamlContent)
            
            // Always load API key from environment variables for security
            val apiKey = System.getenv("BENZINGA_API_KEY") 
                ?: throw IllegalStateException("BENZINGA_API_KEY environment variable is required")
            
            config.copy(
                apiKey = apiKey,
                focusStocks = System.getenv("FOCUS_STOCKS")?.split(",")?.map { it.trim() } ?: config.focusStocks
            )
        } catch (e: Exception) {
            logger.error(e) { "Failed to load config from $path, using defaults" }
            createDefaultConfig()
        }
    }
    
    /**
     * Load configuration from environment variables
     */
    fun loadFromEnvironment(): BenzingaConfig {
        val apiKey = System.getenv("BENZINGA_API_KEY") 
            ?: throw IllegalStateException("BENZINGA_API_KEY environment variable is required")
        
        val focusStocks = System.getenv("FOCUS_STOCKS")?.split(",")?.map { it.trim() }
            ?: listOf("AAPL", "TSLA", "NVDA")
        
        return BenzingaConfig(
            apiKey = apiKey,
            focusStocks = focusStocks
        )
    }
    
    /**
     * Load configuration from AWS Secrets Manager
     */
    suspend fun loadFromAws(secretName: String): BenzingaConfig = withContext(Dispatchers.IO) {
        try {
            // TODO: Implement AWS Secrets Manager integration
            // For now, fallback to environment
            logger.info { "AWS Secrets Manager integration not yet implemented, using environment" }
            loadFromEnvironment()
        } catch (e: Exception) {
            logger.error(e) { "Failed to load config from AWS Secrets Manager" }
            throw e
        }
    }
    
    private fun createDefaultConfig(): BenzingaConfig {
        val apiKey = System.getenv("BENZINGA_API_KEY") 
            ?: throw IllegalStateException("BENZINGA_API_KEY environment variable is required")
        
        return BenzingaConfig(
            apiKey = apiKey,
            focusStocks = listOf("AAPL", "TSLA", "NVDA")
        )
    }
}