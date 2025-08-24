# Kotlin Package Structure Standards

This steering rule defines the standard package structure and organization patterns for Kotlin projects. This structure promotes maintainability, testability, and clear separation of concerns.

## Standard Package Structure

```
src/
├── main/kotlin/com/benzinga/
│   ├── models/                 # Data models and DTOs
│   │   ├── api/               # API response models
│   │   ├── domain/            # Business domain models
│   │   └── config/            # Configuration models
│   ├── interfaces/            # Interface definitions
│   │   ├── client/            # Client interfaces
│   │   ├── repository/        # Repository interfaces
│   │   └── service/           # Service interfaces
│   ├── implementations/       # Interface implementations
│   │   ├── client/            # Client implementations
│   │   ├── repository/        # Repository implementations
│   │   └── service/           # Service implementations
│   ├── config/                # Configuration management
│   │   ├── loaders/           # Configuration loaders
│   │   └── validators/        # Configuration validators
│   ├── di/                    # Dependency injection modules
│   │   ├── modules/           # Koin/Dagger modules
│   │   └── qualifiers/        # DI qualifiers and annotations
│   ├── utils/                 # Utility classes and extensions
│   │   ├── extensions/        # Kotlin extensions
│   │   ├── helpers/           # Helper classes
│   │   └── constants/         # Application constants
│   ├── exceptions/            # Custom exception classes
│   ├── validators/            # Input validation logic
│   └── Application.kt         # Main application entry point
├── test/kotlin/com/benzinga/  # Unit tests (mirror main structure)
├── integTest/kotlin/com/benzinga/ # Integration tests
└── resources/
    ├── application.yml        # Main configuration
    ├── logback.xml           # Logging configuration
    └── test-data/            # Test data files
```

## Package Organization Principles

### 1. Models Package (`models/`)
**Purpose**: Contains all data structures and DTOs
- `api/`: External API response models
- `domain/`: Core business domain models
- `config/`: Configuration data classes

**Examples**:
```kotlin
// models/api/EarningsResponse.kt
data class EarningsResponse(val earnings: List<EarningsData>)

// models/domain/TradingSignal.kt
data class TradingSignal(val symbol: String, val action: SignalAction)

// models/config/BenzingaConfig.kt
data class BenzingaConfig(val apiKey: String, val focusStocks: List<String>)
```

### 2. Interfaces Package (`interfaces/`)
**Purpose**: Define contracts and abstractions
- `client/`: External service client interfaces
- `repository/`: Data access layer interfaces
- `service/`: Business logic service interfaces

**Examples**:
```kotlin
// interfaces/client/BenzingaClient.kt
interface BenzingaClient {
    suspend fun fetchEarnings(): Result<List<EarningsData>>
}

// interfaces/repository/EarningsRepository.kt
interface EarningsRepository {
    suspend fun save(earnings: EarningsData): Result<Unit>
}
```

### 3. Implementations Package (`implementations/`)
**Purpose**: Concrete implementations of interfaces
- Mirror the interfaces package structure
- One implementation per interface (initially)
- Multiple implementations when needed (e.g., MockClient, RealClient)

**Examples**:
```kotlin
// implementations/client/BenzingaClientImpl.kt
class BenzingaClientImpl : BenzingaClient {
    override suspend fun fetchEarnings(): Result<List<EarningsData>> { ... }
}
```

### 4. Configuration Package (`config/`)
**Purpose**: Configuration management and loading
- `loaders/`: Configuration loading logic
- `validators/`: Configuration validation

**Examples**:
```kotlin
// config/loaders/ConfigLoader.kt
class ConfigLoader {
    fun loadConfig(): BenzingaConfig { ... }
}

// config/validators/ConfigValidator.kt
class ConfigValidator {
    fun validate(config: BenzingaConfig): ValidationResult { ... }
}
```

### 5. Dependency Injection Package (`di/`)
**Purpose**: Dependency injection setup and modules
- `modules/`: DI modules (Koin modules, Dagger components)
- `qualifiers/`: Named qualifiers and annotations

**Examples**:
```kotlin
// di/modules/ClientModule.kt
val clientModule = module {
    single<BenzingaClient> { BenzingaClientImpl(get(), get()) }
    single<HttpClient> { createHttpClient() }
}

// di/qualifiers/Qualifiers.kt
object Qualifiers {
    const val PRODUCTION_CLIENT = "production_client"
    const val TEST_CLIENT = "test_client"
}
```

### 6. Utils Package (`utils/`)
**Purpose**: Utility functions, extensions, and helpers
- `extensions/`: Kotlin extension functions
- `helpers/`: Helper classes and utility functions
- `constants/`: Application-wide constants

**Examples**:
```kotlin
// utils/extensions/StringExtensions.kt
fun String.toSymbolList(): List<String> = this.split(",").map { it.trim().uppercase() }

// utils/helpers/DateHelper.kt
object DateHelper {
    fun formatEarningsDate(date: LocalDate): String { ... }
}

// utils/constants/ApiConstants.kt
object ApiConstants {
    const val BASE_URL = "https://api.benzinga.com"
    const val DEFAULT_TIMEOUT = 30_000L
}
```

## Testing Structure

### Unit Tests (`src/test/kotlin/`)
- Mirror the main package structure
- Test individual classes and functions in isolation
- Use mocks for dependencies

### Integration Tests (`src/integTest/kotlin/`)
- Test complete workflows and integrations
- Use real or containerized dependencies
- Focus on end-to-end scenarios

**Examples**:
```kotlin
// test/kotlin/com/benzinga/client/BenzingaClientTest.kt (Unit test)
class BenzingaClientTest {
    @Test
    fun `should fetch earnings successfully`() { ... }
}

// integTest/kotlin/com/benzinga/BenzingaIntegrationTest.kt (Integration test)
class BenzingaIntegrationTest {
    @Test
    fun `should connect to real Benzinga API and fetch data`() { ... }
}
```

## Scripts and Automation (`scripts/`)

**Purpose**: Build scripts, deployment scripts, and automation
- `build/`: Build-related scripts
- `deploy/`: Deployment scripts
- `dev/`: Development helper scripts

**Examples**:
```bash
# scripts/dev/start-local-env.sh
#!/bin/bash
# Start local development environment

# scripts/build/run-quality-checks.sh
#!/bin/bash
# Run all quality checks (detekt, tests, etc.)
```

## Kiro Specs (`.kiro/specs/`)

**Purpose**: Feature specifications and implementation plans
- One directory per feature/epic
- Contains requirements.md, design.md, tasks.md
- Tracks implementation progress

## File Naming Conventions

### Classes and Interfaces
- **Interfaces**: Descriptive names without "I" prefix (e.g., `BenzingaClient`, not `IBenzingaClient`)
- **Implementations**: Interface name + "Impl" suffix (e.g., `BenzingaClientImpl`)
- **Data classes**: Descriptive domain names (e.g., `EarningsData`, `TradingSignal`)
- **Enums**: Singular names (e.g., `SignalAction`, not `SignalActions`)

### Files and Packages
- **Package names**: lowercase, descriptive (e.g., `client`, `models`, `utils`)
- **File names**: Match the primary class name (e.g., `BenzingaClient.kt`)
- **Test files**: Class name + "Test" suffix (e.g., `BenzingaClientTest.kt`)

## Migration Strategy

When refactoring existing code to this structure:

1. **Create new package structure** without moving files initially
2. **Move interfaces first** to establish contracts
3. **Move models** to centralize data structures
4. **Move implementations** to follow interfaces
5. **Update imports** and dependency injection
6. **Move tests** to match new structure
7. **Update build scripts** and documentation

## Benefits of This Structure

1. **Clear Separation of Concerns**: Each package has a specific responsibility
2. **Interface-First Design**: Promotes testability and flexibility
3. **Consistent Organization**: Easy to navigate and understand
4. **Scalable**: Structure grows naturally with project complexity
5. **Team Collaboration**: Clear conventions reduce confusion
6. **Testing Support**: Structure supports both unit and integration testing

## Integration with Existing Project

Your current benzinga-client project already follows many of these patterns:
- ✅ `models/` package exists
- ✅ `config/` package exists  
- ✅ `di/` package exists
- ✅ `client/` interfaces and implementations
- ✅ Integration tests in separate source set
- ✅ Scripts directory exists

**Recommended improvements**:
- Separate interfaces from implementations
- Organize utils into subpackages
- Standardize test package structure
- Add validation and exception packages

This structure aligns with the Kotlin code quality standards and supports maintainable, testable code architecture.