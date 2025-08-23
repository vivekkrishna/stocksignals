package com.benzinga

import io.ktor.client.*
import io.ktor.client.engine.cio.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.LocalDate
import mu.KotlinLogging

private val logger = KotlinLogging.logger {}

/**
 * Simple test to check Benzinga Calendar API response format
 */
fun main() = runBlocking {
    val apiKey = System.getenv("BENZINGA_API_KEY") ?: "bz.25IKT3VOOTTGOIER7ZT6HFAUT7B32ZK5"
    val httpClient = HttpClient(CIO)
    
    try {
        val symbols = listOf("AAPL")
        val dateFrom = LocalDate(2024, 1, 1)
        
        val url = "https://api.benzinga.com/api/v2.1/calendar/earnings" +
                "?token=$apiKey" +
                "&symbols=${symbols.joinToString(",")}" +
                "&date_from=$dateFrom"
        
        logger.info { "Testing calendar API: $url" }
        
        val response = httpClient.get(url)
        val responseText = response.bodyAsText()
        
        println("Status: ${response.status}")
        println("Response: $responseText")
        
    } catch (e: Exception) {
        logger.error(e) { "Error testing calendar API" }
    } finally {
        httpClient.close()
    }
}