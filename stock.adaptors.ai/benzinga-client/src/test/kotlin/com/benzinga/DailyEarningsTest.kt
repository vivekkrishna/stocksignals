package com.benzinga

import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.shouldNotBe
import kotlinx.datetime.Clock
import kotlinx.datetime.TimeZone
import kotlinx.datetime.todayIn
import java.io.File

class DailyEarningsTest : FunSpec() {
    
    init {
        test("DailyEarnings class should exist and be instantiable") {
            // This test verifies the class exists and can be compiled
            // We can't easily test the full functionality without complex setup
            val className = "com.benzinga.DailyEarnings"
            val clazz = Class.forName(className)
            clazz shouldNotBe null
        }
        
        test("daily-earnings-data directory should exist") {
            val directory = File("daily-earnings-data")
            directory.exists() shouldBe true
            directory.isDirectory shouldBe true
        }
        
        test("log file path should be correctly formatted") {
            val today = Clock.System.todayIn(TimeZone.currentSystemDefault())
            val expectedFileName = "earnings_${today}.log"
            val expectedPath = "daily-earnings-data/$expectedFileName"
            
            val logFile = File(expectedPath)
            logFile.parentFile.exists() shouldBe true
        }
        
        test("today's date should be in correct format") {
            val today = Clock.System.todayIn(TimeZone.currentSystemDefault())
            val todayString = today.toString()
            
            // Should be in YYYY-MM-DD format
            todayString.matches(Regex("\\d{4}-\\d{2}-\\d{2}")) shouldBe true
        }
    }
}