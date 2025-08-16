# Data Ingestion Service

This directory contains the Data Ingestion Service components that orchestrate multiple data sources.

## Components

- `MultiSourceStreamManager.ts` - Orchestrates multiple data sources per stock
- `SourceRegistry.ts` - Manages pluggable data source factories
- `ConfigurationLoader.ts` - Loads and validates multi-source configurations

## Architecture

The Data Ingestion Service sits between individual data sources and the Event Router, providing:
- Multi-source configuration management
- Source health monitoring
- Data aggregation from multiple sources
- Failover and redundancy