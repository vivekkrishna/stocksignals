# Earnings Calendar API Usage

## New Method: `getStocksScheduledForEarnings(Date)`

This method fetches a list of stock symbols scheduled for earnings announcements on a specific date using the Benzinga Calendar Earnings API.

### Method Signature

```kotlin
suspend fun getStocksScheduledForEarnings(date: LocalDate): Result<List<String>>
```

### Parameters

- `date`: The date to query for earnings announcements (LocalDate format)

### Returns

- `Result<List<String>>`: A Result containing a list of stock symbols scheduled for earnings on the given date

### Usage Example

```kotlin
import kotlinx.datetime.LocalDate
import com.benzinga.client.BenzingaClient

// Initialize the client (assuming you have proper DI setup)
val benzingaClient: BenzingaClient = // ... your client instance

// Get stocks scheduled for earnings on a specific date
val targetDate = LocalDate(2024, 8, 23)
val result = benzingaClient.getStocksScheduledForEarnings(targetDate)

result.fold(
    onSuccess = { stockSymbols ->
        println("Stocks scheduled for earnings on $targetDate:")
        stockSymbols.forEach { symbol ->
            println("- $symbol")
        }
        println("Total: ${stockSymbols.size} stocks")
    },
    onFailure = { error ->
        println("Failed to fetch earnings calendar: ${error.message}")
    }
)
```

### API Details

The method uses the Benzinga Calendar Earnings API:
- **Endpoint**: `https://api.benzinga.com/api/v2.1/calendar/earnings`
- **Parameters**: 
  - `token`: Your Benzinga API key
  - `parameters[date]`: The date in YYYY-MM-DD format

### Response Format

The API returns earnings data in the following format:

```json
{
  "earnings": [
    {
      "id": "12345",
      "date": "2024-08-23",
      "ticker": "AAPL",
      "exchange": "NASDAQ",
      "name": "Apple Inc.",
      "period": "Q3",
      "eps": "1.25",
      "epsEst": "1.20",
      // ... other fields
    },
    // ... more earnings records
  ]
}
```

The method extracts unique ticker symbols from this response and returns them as a list.

### Error Handling

The method handles various error scenarios:
- **401 Unauthorized**: Invalid or expired API key
- **Network errors**: Connection issues
- **Parsing errors**: Invalid response format
- **Empty results**: No earnings scheduled for the given date

### Integration with Existing Code

This method can be used alongside existing methods like:
- `fetchEarningsCalendar()` - For detailed earnings data
- `getCurrentPrice()` - To get current prices for the scheduled stocks
- `fetchGuidanceData()` - To get guidance information for the stocks

### Example: Combined Usage

```kotlin
// Get stocks scheduled for earnings
val earningsDate = LocalDate(2024, 8, 23)
val stocksResult = benzingaClient.getStocksScheduledForEarnings(earningsDate)

stocksResult.onSuccess { stocks ->
    // Get current prices for these stocks
    stocks.forEach { symbol ->
        val priceResult = benzingaClient.getCurrentPrice(symbol)
        priceResult.onSuccess { quote ->
            println("$symbol: ${quote.last} (${quote.changePercent}%)")
        }
    }
}
```

This method provides a convenient way to identify which stocks have earnings announcements on any given date, making it easier to focus trading strategies and analysis on relevant securities.