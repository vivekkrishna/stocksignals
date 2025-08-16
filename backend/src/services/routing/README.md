# Event Router

This directory contains the Event Router components that implement the dual-path processing strategy.

## Components

- `EventRouter.ts` - Routes events between fast path and background path
- `FastPathProcessor.ts` - Handles <1.2s signal generation
- `BackgroundPathProcessor.ts` - Handles comprehensive analysis (Phase 2)

## Architecture

The Event Router implements the core dual-path processing:
- Fast Path: Event → Scenario Cache → Instant Signal (1.2s)
- Background Path: Event → Full Analysis → Enhanced Signal (60s)