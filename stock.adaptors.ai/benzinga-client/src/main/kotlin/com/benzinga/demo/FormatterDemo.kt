package com.benzinga.demo

import com.benzinga.models.*
import com.benzinga.signals.*
import com.benzinga.utils.SignalFormatter
import kotlinx.datetime.LocalDate
import java.math.BigDecimal

/**
 * Demo to showcase the beautiful signal formatting
 */
fun main() {
    println("🎨 Signal Formatter Demo")
    println("=" .repeat(80))
    
    // Create a sample earnings message
    val earningsMessage = EarningsMessage(
        id = "demo_signal",
        symbol = "AAPL",
        date = LocalDate.fromEpochDays(19000),
        period = "Q1",
        eps = EarningsData(
            actual = BigDecimal("2.46"),
            estimate = BigDecimal("2.35"),
            prior = BigDecimal("2.18"),
            surprisePercent = BigDecimal("4.68")
        ),
        revenue = RevenueData(
            actual = BigDecimal("127900000000"),
            estimate = BigDecimal("124300000000"),
            prior = BigDecimal("117150000000"),
            surprisePercent = BigDecimal("2.90")
        ),
        guidance = GuidanceData(
            epsGuidance = "Guidance raised for next quarter",
            revenueGuidance = "Revenue outlook improved"
        )
    )
    
    // Create a sample signal
    val signal = EarningsSignal(
        symbol = "AAPL",
        action = SignalAction.BUY,
        confidence = 0.87,
        reasoning = "Triple beat: EPS +4.68%, Revenue +2.90%, Guidance raised",
        timestamp = kotlinx.datetime.Clock.System.now(),
        earningsData = EarningsSignalData(
            epsActual = "2.46",
            epsEstimate = "2.35",
            epsSurprisePercent = "4.68",
            revenueActual = "127900000000",
            revenueEstimate = "124300000000",
            revenueSurprisePercent = "2.90",
            hasGuidance = true,
            guidanceType = "raised"
        ),
        priceData = PriceSignalData(
            currentPrice = "175.43",
            previousClose = "172.18",
            changePercent = "+1.89%",
            volume = 2500000L,
            tradingHalted = false,
            priceContext = "at $175.43 (+1.89%)"
        ),
        metadata = SignalMetadata(
            epsSuprise = 4.68,
            revenueSuprise = 2.90,
            guidanceDirection = "raised",
            importance = 5,
            signalScore = 85.2,
            processingTimeMs = 45,
            priceDataAvailable = true
        )
    )
    
    // Display full formatted signal
    println("\n📊 FULL SIGNAL FORMAT:")
    println(SignalFormatter.formatSignal(signal, includeTimestamp = true))
    
    // Display compact signal
    println("\n📱 COMPACT SIGNAL FORMAT:")
    println(SignalFormatter.formatCompactSignal(signal))
    
    // Create a SELL signal example
    val sellSignal = signal.copy(
        action = SignalAction.SELL,
        confidence = 0.82,
        reasoning = "Major miss: EPS -13.04%, Revenue -6.67%",
        earningsData = signal.earningsData.copy(
            epsSurprisePercent = "-13.04",
            revenueSurprisePercent = "-6.67"
        ),
        priceData = signal.priceData?.copy(
            currentPrice = "298.75",
            changePercent = "-2.45%",
            priceContext = "at $298.75 (-2.45%)"
        ),
        metadata = signal.metadata.copy(
            epsSuprise = -13.04,
            revenueSuprise = -6.67,
            signalScore = 25.8
        )
    )
    
    println("\n🔴 SELL SIGNAL EXAMPLE:")
    println(SignalFormatter.formatCompactSignal(sellSignal))
    
    // Create a HOLD signal example
    val holdSignal = signal.copy(
        action = SignalAction.HOLD,
        confidence = 0.52,
        reasoning = "Mixed results: EPS +1.2%, Revenue -0.8%",
        earningsData = signal.earningsData.copy(
            epsSurprisePercent = "1.2",
            revenueSurprisePercent = "-0.8"
        ),
        priceData = signal.priceData?.copy(
            currentPrice = "2847.92",
            changePercent = "+0.15%",
            priceContext = "at $2847.92 (+0.15%)"
        ),
        metadata = signal.metadata.copy(
            epsSuprise = 1.2,
            revenueSuprise = -0.8,
            signalScore = 52.1
        )
    )
    
    println("\n🟡 HOLD SIGNAL EXAMPLE:")
    println(SignalFormatter.formatCompactSignal(holdSignal))
    
    println("\n✨ Beautiful formatting complete!")
}