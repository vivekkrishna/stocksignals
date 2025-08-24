plugins {
    kotlin("jvm") version "2.0.21"
    kotlin("plugin.serialization") version "2.0.21"
    application
}

group = "com.benzinga"
version = "1.0.0"

repositories {
    mavenCentral()
}

// Separate integration test source set
sourceSets {
    create("integTest") {
        kotlin.srcDir("src/integTest/kotlin")
        resources.srcDir("src/integTest/resources")
        compileClasspath += sourceSets.main.get().output
        runtimeClasspath += sourceSets.main.get().output
    }
}

val integTestImplementation by configurations.getting {
    extendsFrom(configurations.testImplementation.get())
}

dependencies {
    // Ktor Client
    implementation("io.ktor:ktor-client-core:2.3.4")
    implementation("io.ktor:ktor-client-cio:2.3.4")
    implementation("io.ktor:ktor-client-websockets:2.3.4")
    implementation("io.ktor:ktor-client-content-negotiation:2.3.4")
    implementation("io.ktor:ktor-serialization-kotlinx-json:2.3.4")
    implementation("io.ktor:ktor-client-logging:2.3.4")
    
    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-jdk8:1.7.3")
    
    // Serialization
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.6.0")
    implementation("org.jetbrains.kotlinx:kotlinx-datetime:0.4.1")
    
    // Dependency Injection
    implementation("io.insert-koin:koin-core:3.4.3")
    
    // Logging
    implementation("ch.qos.logback:logback-classic:1.4.11")
    implementation("io.github.microutils:kotlin-logging-jvm:3.0.5")
    
    // Configuration
    implementation("com.charleskorn.kaml:kaml:0.55.0")
    
    // Testing
    testImplementation("io.kotest:kotest-runner-junit5:5.7.2")
    testImplementation("io.kotest:kotest-assertions-core:5.7.2")
    testImplementation("io.kotest:kotest-property:5.7.2")
    testImplementation("io.mockk:mockk:1.13.7")
    testImplementation("io.ktor:ktor-client-mock:2.3.4")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.7.3")
    
    // Integration Testing
    testImplementation("org.testcontainers:junit-jupiter:1.19.0")
    testImplementation("io.kotest.extensions:kotest-extensions-testcontainers:2.0.2")
    
    // Koin testing for integration tests
    "integTestImplementation"("io.insert-koin:koin-test:3.4.3")
    "integTestImplementation"("io.insert-koin:koin-test-junit5:3.4.3")
}

tasks.withType<Test> {
    useJUnitPlatform()
    
    // Set system properties for tests
    systemProperty("kotest.framework.timeout", "60000")
    systemProperty("kotest.framework.invocation.timeout", "30000")
}

task<Test>("integrationTest") {
    description = "Runs integration tests with real Benzinga API"
    group = "verification"
    testClassesDirs = sourceSets["integTest"].output.classesDirs
    classpath = sourceSets["integTest"].runtimeClasspath
    shouldRunAfter("test")
    
    // Only run if API key is provided
    onlyIf {
        System.getenv("BENZINGA_API_KEY") != null
    }
    
    systemProperty("BENZINGA_API_KEY", System.getenv("BENZINGA_API_KEY") ?: "")
    systemProperty("kotest.framework.timeout", "120000") // 2 minutes for integration tests
    
    // Enable test output
    testLogging {
        events("passed", "skipped", "failed", "standardOut", "standardError")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
        showStandardStreams = true
    }
    
    // Force tests to run (disable caching for integration tests)
    outputs.upToDateWhen { false }
}

tasks.named("check") {
    dependsOn("integrationTest")
}

kotlin {
    jvmToolchain(21)
}

application {
    mainClass.set("com.benzinga.ApplicationKt")
}

// Milestone 1.1: Terminal streaming task
tasks.register<JavaExec>("streamStocks") {
    description = "Stream real-time stock data to terminal (Milestone 1.1)"
    group = "application"
    classpath = sourceSets.main.get().runtimeClasspath
    mainClass.set("com.benzinga.ApplicationKt")
    
    // Default to focus stocks if no args provided
    if (!project.hasProperty("stocks")) {
        args = listOf("stream", "--stocks=AAPL,TSLA,NVDA,MSFT,GOOGL")
    } else {
        args = listOf("stream", "--stocks=${project.property("stocks")}")
    }
}

// Tomorrow's Earnings Monitor task (using main Application)
tasks.register<JavaExec>("tomorrowEarnings") {
    description = "Monitor real-time earnings for tomorrow's reporting companies"
    group = "application"
    classpath = sourceSets.main.get().runtimeClasspath
    mainClass.set("com.benzinga.ApplicationKt")
}

// Daily Earnings Launcher task
tasks.register<JavaExec>("dailyEarnings") {
    description = "Launch daily earnings monitoring with today's earnings stocks"
    group = "application"
    classpath = sourceSets.main.get().runtimeClasspath
    mainClass.set("com.benzinga.DailyEarningsKt")
    
    // Ensure daily-earnings-data directory exists
    doFirst {
        File("daily-earnings-data").mkdirs()
    }
}