package com.benzinga.utils

import com.benzinga.signals.EarningsSignal
import com.benzinga.signals.SignalAction
import java.time.LocalTime
import java.time.format.DateTimeFormatter

/**
 * Beautiful signal formatter with boxes and organized display
 */
object SignalFormatter {
    
    private const val BOX_WIDTH = 80
    private const val HORIZONTAL_LINE = "═"
    private const val VERTICAL_LINE = "║"
    private const val TOP_LEFT = "╔"
    private const val TOP_RIGHT = "╗"
    private const val BOTTOM_LEFT = "╚"
    private const val BOTTOM_RIGHT = "╝"
    private const val CROSS = "╬"
    private const val T_DOWN = "╦"
    private const val T_UP = "╩"
    private const val T_RIGHT = "╠"
    private const val T_LEFT = "╣"
    
    /**
     * Format signal with beautiful box display
     */
    fun formatSignal(signal: EarningsSignal, includeTimestamp: Boolean = true): String {
        val sb = StringBuilder()
        
        // Header with timestamp
        if (includeTimestamp) {
            val timestamp = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"))
            sb.appendLine(createHeader("TRADING SIGNAL - $timestamp"))
        } else {
            sb.appendLine(createHeader("TRADING SIGNAL"))
        }
        
        // Main signal info
        sb.appendLine(createSignalSection(signal))
        
        // Price information (always show, even if unavailable)
        sb.appendLine(createPriceInfoSection(signal.priceData))
        
        // Earnings data
        sb.appendLine(createEarningsSection(signal))
        
        // Analysis details
        sb.appendLine(createAnalysisSection(signal))
        
        // Footer
        sb.appendLine(createFooter(signal))
        
        return sb.toString()
    }
    
    /**
     * Format compact signal for streaming (single line with box)
     */
    fun formatCompactSignal(signal: EarningsSignal): String {
        val actionEmoji = getActionEmoji(signal.action)
        val confidence = String.format("%.1f", signal.confidence * 100)
        val price = signal.priceData?.currentPrice?.let { "$${it}" } ?: "N/A"
        val change = signal.priceData?.changePercent ?: "N/A"
        
        return buildString {
            appendLine("┌${"─".repeat(BOX_WIDTH - 2)}┐")
            val line1 = "$actionEmoji ${signal.action} ${signal.symbol} │ ${confidence}% │ $price ($change)"
            val padding1 = BOX_WIDTH - line1.length - 4
            appendLine("│ $line1${" ".repeat(maxOf(0, padding1))} │")
            val maxReasoningLength = BOX_WIDTH - 4
            val reasoning = if (signal.reasoning.length > maxReasoningLength) {
                signal.reasoning.take(maxReasoningLength - 3) + "..."
            } else {
                signal.reasoning
            }
            val padding2 = BOX_WIDTH - reasoning.length - 4
            appendLine("│ $reasoning${" ".repeat(maxOf(0, padding2))} │")
            appendLine("└${"─".repeat(BOX_WIDTH - 2)}┘")
        }
    }
    
    private fun createHeader(title: String): String {
        val padding = (BOX_WIDTH - title.length - 4) / 2
        val leftPadding = " ".repeat(padding)
        val rightPadding = " ".repeat(BOX_WIDTH - title.length - 4 - padding)
        
        return buildString {
            appendLine("$TOP_LEFT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$TOP_RIGHT")
            appendLine("$VERTICAL_LINE$leftPadding$title$rightPadding$VERTICAL_LINE")
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
        }
    }
    
    private fun createSignalSection(signal: EarningsSignal): String {
        val actionEmoji = getActionEmoji(signal.action)
        val actionText = signal.action.toString()
        val confidence = String.format("%.1f", signal.confidence * 100)
        val confidenceBar = createConfidenceBar(signal.confidence)
        
        return buildString {
            appendLine("$VERTICAL_LINE ${formatLine("RECOMMENDATION", "$actionEmoji $actionText")} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("CONFIDENCE", "$confidence% $confidenceBar")} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("SYMBOL", signal.symbol)} $VERTICAL_LINE")
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
        }
    }
    
    private fun createPriceInfoSection(priceData: com.benzinga.signals.PriceSignalData?): String {
        return buildString {
            appendLine("$VERTICAL_LINE ${centerText("PRICE INFORMATION", BOX_WIDTH - 4)} $VERTICAL_LINE")
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
            
            if (priceData != null) {
                appendLine("$VERTICAL_LINE ${formatLine("CURRENT PRICE", "$${priceData.currentPrice}")} $VERTICAL_LINE")
                priceData.previousClose?.let { prevClose ->
                    appendLine("$VERTICAL_LINE ${formatLine("PREVIOUS CLOSE", "$${prevClose}")} $VERTICAL_LINE")
                }
                priceData.changePercent?.let { change ->
                    val changeEmoji = if (change.startsWith("+")) "📈" else if (change.startsWith("-")) "📉" else "➡️"
                    appendLine("$VERTICAL_LINE ${formatLine("CHANGE", "$changeEmoji $change")} $VERTICAL_LINE")
                }
                priceData.volume?.let { volume ->
                    val volumeFormatted = formatVolume(volume)
                    appendLine("$VERTICAL_LINE ${formatLine("VOLUME", volumeFormatted)} $VERTICAL_LINE")
                }
                if (priceData.tradingHalted) {
                    appendLine("$VERTICAL_LINE ${formatLine("STATUS", "⚠️ TRADING HALTED")} $VERTICAL_LINE")
                }
            } else {
                appendLine("$VERTICAL_LINE ${formatLine("CURRENT PRICE", "⚠️ Price data unavailable")} $VERTICAL_LINE")
                appendLine("$VERTICAL_LINE ${formatLine("STATUS", "Unable to fetch current price")} $VERTICAL_LINE")
            }
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
        }
    }
    

    
    private fun createPriceSection(priceData: com.benzinga.signals.PriceSignalData): String {
        return buildString {
            appendLine("$VERTICAL_LINE ${formatLine("CURRENT PRICE", "$${priceData.currentPrice}")} $VERTICAL_LINE")
            priceData.previousClose?.let { prevClose ->
                appendLine("$VERTICAL_LINE ${formatLine("PREVIOUS CLOSE", "$${prevClose}")} $VERTICAL_LINE")
            }
            priceData.changePercent?.let { change ->
                val changeEmoji = if (change.startsWith("+")) "📈" else if (change.startsWith("-")) "📉" else "➡️"
                appendLine("$VERTICAL_LINE ${formatLine("CHANGE", "$changeEmoji $change")} $VERTICAL_LINE")
            }
            priceData.volume?.let { volume ->
                val volumeFormatted = formatVolume(volume)
                appendLine("$VERTICAL_LINE ${formatLine("VOLUME", volumeFormatted)} $VERTICAL_LINE")
            }
            if (priceData.tradingHalted) {
                appendLine("$VERTICAL_LINE ${formatLine("STATUS", "⚠️ TRADING HALTED")} $VERTICAL_LINE")
            }
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
        }
    }
    
    private fun createEarningsSection(signal: EarningsSignal): String {
        val earningsData = signal.earningsData
        
        return buildString {
            appendLine("$VERTICAL_LINE ${centerText("EARNINGS DATA", BOX_WIDTH - 4)} $VERTICAL_LINE")
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
            
            // EPS Data
            val epsActual = earningsData.epsActual ?: "N/A"
            val epsEstimate = earningsData.epsEstimate ?: "N/A"
            val epsSurprise = earningsData.epsSurprisePercent?.let { "${it}%" } ?: "N/A"
            val epsEmoji = getPerformanceEmoji(earningsData.epsSurprisePercent)
            
            appendLine("$VERTICAL_LINE ${formatLine("EPS ACTUAL", "$epsEmoji $epsActual")} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("EPS ESTIMATE", epsEstimate)} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("EPS SURPRISE", epsSurprise)} $VERTICAL_LINE")
            
            // Revenue Data
            val revenueActual = earningsData.revenueActual?.let { formatLargeNumber(it) } ?: "N/A"
            val revenueEstimate = earningsData.revenueEstimate?.let { formatLargeNumber(it) } ?: "N/A"
            val revenueSurprise = earningsData.revenueSurprisePercent?.let { "${it}%" } ?: "N/A"
            val revenueEmoji = getPerformanceEmoji(earningsData.revenueSurprisePercent)
            
            appendLine("$VERTICAL_LINE ${formatLine("REVENUE ACTUAL", "$revenueEmoji $revenueActual")} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("REVENUE ESTIMATE", revenueEstimate)} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("REVENUE SURPRISE", revenueSurprise)} $VERTICAL_LINE")
            
            // Guidance
            if (earningsData.hasGuidance) {
                val guidanceEmoji = when (earningsData.guidanceType) {
                    "raised" -> "📈"
                    "lowered" -> "📉"
                    "maintained" -> "➡️"
                    else -> "❓"
                }
                appendLine("$VERTICAL_LINE ${formatLine("GUIDANCE", "$guidanceEmoji ${earningsData.guidanceType?.uppercase() ?: "PROVIDED"}")} $VERTICAL_LINE")
            }
            
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
        }
    }
    
    private fun createAnalysisSection(signal: EarningsSignal): String {
        val metadata = signal.metadata
        
        return buildString {
            appendLine("$VERTICAL_LINE ${centerText("ANALYSIS DETAILS", BOX_WIDTH - 4)} $VERTICAL_LINE")
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
            
            appendLine("$VERTICAL_LINE ${formatLine("SIGNAL SCORE", String.format("%.1f/100", metadata.signalScore))} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("IMPORTANCE", "${metadata.importance}/5 ${getImportanceStars(metadata.importance)}")} $VERTICAL_LINE")
            appendLine("$VERTICAL_LINE ${formatLine("PROCESSING TIME", "${metadata.processingTimeMs}ms")} $VERTICAL_LINE")
            
            // Key reasoning (wrapped)
            val reasoning = signal.reasoning
            val maxReasoningLength = BOX_WIDTH - 6
            if (reasoning.length > maxReasoningLength) {
                val lines = reasoning.chunked(maxReasoningLength)
                appendLine("$VERTICAL_LINE ${formatLine("REASONING", "")} $VERTICAL_LINE")
                lines.forEach { line ->
                    appendLine("$VERTICAL_LINE   ${line.padEnd(BOX_WIDTH - 6)} $VERTICAL_LINE")
                }
            } else {
                appendLine("$VERTICAL_LINE ${formatLine("REASONING", reasoning)} $VERTICAL_LINE")
            }
            
            appendLine("$T_RIGHT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$T_LEFT")
        }
    }
    
    private fun createFooter(signal: EarningsSignal): String {
        val timestamp = signal.timestamp.toString().substring(0, 19)
        val footerText = "Generated at $timestamp"
        val padding = (BOX_WIDTH - footerText.length - 4) / 2
        val leftPadding = " ".repeat(padding)
        val rightPadding = " ".repeat(BOX_WIDTH - footerText.length - 4 - padding)
        
        return buildString {
            appendLine("$VERTICAL_LINE$leftPadding$footerText$rightPadding$VERTICAL_LINE")
            appendLine("$BOTTOM_LEFT${HORIZONTAL_LINE.repeat(BOX_WIDTH - 2)}$BOTTOM_RIGHT")
        }
    }
    
    private fun formatLine(label: String, value: String): String {
        val maxValueLength = BOX_WIDTH - label.length - 8 // Account for spacing and borders
        val truncatedValue = if (value.length > maxValueLength) {
            value.take(maxValueLength - 3) + "..."
        } else {
            value
        }
        
        val totalContentLength = label.length + truncatedValue.length + 3 // 3 for ": " and space
        val padding = BOX_WIDTH - totalContentLength - 4 // 4 for borders and spaces
        
        return "$label: $truncatedValue${" ".repeat(maxOf(0, padding))}"
    }
    
    private fun centerText(text: String, width: Int): String {
        val padding = (width - text.length) / 2
        val leftPadding = " ".repeat(padding)
        val rightPadding = " ".repeat(width - text.length - padding)
        return "$leftPadding$text$rightPadding"
    }
    
    private fun getActionEmoji(action: SignalAction): String {
        return when (action) {
            SignalAction.BUY -> "🟢"
            SignalAction.SELL -> "🔴"
            SignalAction.HOLD -> "🟡"
        }
    }
    
    private fun getActionColor(action: SignalAction): String {
        return when (action) {
            SignalAction.BUY -> "GREEN"
            SignalAction.SELL -> "RED"
            SignalAction.HOLD -> "YELLOW"
        }
    }
    
    private fun createConfidenceBar(confidence: Double): String {
        val barLength = 20
        val filledLength = (confidence * barLength).toInt()
        val emptyLength = barLength - filledLength
        
        return "[${"█".repeat(filledLength)}${" ".repeat(emptyLength)}]"
    }
    
    private fun getPerformanceEmoji(surprisePercent: String?): String {
        return try {
            val percent = surprisePercent?.replace("%", "")?.toDoubleOrNull() ?: 0.0
            when {
                percent > 5.0 -> "🚀"
                percent > 0.0 -> "📈"
                percent < -5.0 -> "💥"
                percent < 0.0 -> "📉"
                else -> "➡️"
            }
        } catch (e: Exception) {
            "❓"
        }
    }
    
    private fun getImportanceStars(importance: Int): String {
        return "⭐".repeat(importance) + "☆".repeat(5 - importance)
    }
    
    private fun formatLargeNumber(numberStr: String): String {
        return try {
            val number = numberStr.toLongOrNull() ?: return numberStr
            when {
                number >= 1_000_000_000_000 -> String.format("%.1fT", number / 1_000_000_000_000.0)
                number >= 1_000_000_000 -> String.format("%.1fB", number / 1_000_000_000.0)
                number >= 1_000_000 -> String.format("%.1fM", number / 1_000_000.0)
                number >= 1_000 -> String.format("%.1fK", number / 1_000.0)
                else -> numberStr
            }
        } catch (e: Exception) {
            numberStr
        }
    }
    
    private fun formatVolume(volume: Long): String {
        return when {
            volume >= 1_000_000_000 -> String.format("%.1fB", volume / 1_000_000_000.0)
            volume >= 1_000_000 -> String.format("%.1fM", volume / 1_000_000.0)
            volume >= 1_000 -> String.format("%.1fK", volume / 1_000.0)
            else -> volume.toString()
        }
    }
}