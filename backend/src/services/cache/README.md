# Scenario Cache

This directory contains the Scenario Cache components for fast signal generation.

## Components

- `ScenarioCache.ts` - Main scenario cache implementation
- `ScenarioMatcher.ts` - Pattern matching for earnings/guidance scenarios
- `CacheManager.ts` - Cache lifecycle and invalidation

## Architecture

The Scenario Cache enables <1s signal generation by pre-computing responses to common market scenarios.