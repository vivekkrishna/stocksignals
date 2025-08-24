package com.benzinga.config

import kotlinx.serialization.Serializable
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/**
 * Benzinga client configuration
 */
@Serializable
data class BenzingaConfig(
    val apiKey: String = "", // Will be overridden from environment variable
    val focusStocks: List<String> = listOf("AAPL", "TSLA", "NVDA"),
    val streams: StreamConfig = StreamConfig(),
    val connection: ConnectionConfig = ConnectionConfig()
)

/**
 * Stream configuration
 */
@Serializable
data class StreamConfig(
    val news: StreamEndpoint = StreamEndpoint(
        enabled = true,
        url = "wss://api.benzinga.com/api/v1/news/stream"
    ),
    val earnings: StreamEndpoint = StreamEndpoint(
        enabled = true,
        url = "wss://api.benzinga.com/api/v2.1/calendar/earnings/stream"
    )
)

/**
 * Individual stream endpoint configuration
 */
@Serializable
data class StreamEndpoint(
    val enabled: Boolean,
    val url: String
)

/**
 * Connection configuration
 */
@Serializable
data class ConnectionConfig(
    val timeout: Duration = 30.seconds,
    val maxReconnectAttempts: Int = 5,
    val reconnectDelay: Duration = 5.seconds,
    val heartbeatInterval: Duration = 30.seconds
)

