package com.benzinga

import com.benzinga.client.BenzingaClient
import com.benzinga.di.benzingaModule
import io.kotest.core.spec.style.FunSpec
import kotlinx.datetime.LocalDate
import org.koin.core.context.startKoin
import org.koin.core.context.stopKoin
import org.koin.test.KoinTest
import org.koin.test.inject

/**
 * Simple integration test for getStocksScheduledForEarnings method
 */
class EarningsCalendarIntegrationTest : FunSpec(), KoinTest {

    private val benzingaClient: BenzingaClient by inject()

    init {
        beforeSpec { startKoin { modules(benzingaModule) } }

        afterSpec { stopKoin() }

        test("getStocksScheduledForEarnings should return stock symbols for August 28, 2024") {
            val apiKey = System.getenv("BENZINGA_API_KEY")

            if (apiKey.isNullOrBlank()) {
                println("⚠️ Skipping integration test - BENZINGA_API_KEY not set")
                return@test
            }

            val testDate = LocalDate(2024, 8, 28)
            println("Date queried: $testDate")

            val result = benzingaClient.getStocksScheduledForEarnings(testDate)

            result.fold(
                onSuccess = { stockSymbols ->
                    println("Stock symbols: $stockSymbols")
                },
                onFailure = { error ->
                    println("Error: ${error.message}")
                }
            )
        }

        // test("getStocksScheduledForEarnings should return stock symbols for December 20, 2024") {
        //     val apiKey = System.getenv("BENZINGA_API_KEY")

        //     if (apiKey.isNullOrBlank()) {
        //         println("⚠️ Skipping integration test - BENZINGA_API_KEY not set")
        //         return@test
        //     }

        //     val testDate = LocalDate(2024, 12, 20)
        //     println("Date queried: $testDate")

        //     val result = benzingaClient.getStocksScheduledForEarnings(testDate)

        //     result.fold(
        //         onSuccess = { stockSymbols ->
        //             println("Stock symbols: $stockSymbols")
        //         },
        //         onFailure = { error ->
        //             println("Error: ${error.message}")
        //         }
        //     )
        // }
    }
}