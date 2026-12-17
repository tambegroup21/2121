# ADR-003: Deterministic Non-AI Automation & Integer Minor-Unit Monetary Math

- **Status**: Accepted
- **Date**: 2026-12-16

## Context
Parts 1–28 mandate strictly non-AI deterministic software (no LLMs, AI chatbots, or AI agents) and reliable multi-currency financial calculations without floating-point precision drift (Part 22.3).

## Decision
1. Keep all workflows, universal search, analytics, and operational metrics purely deterministic TypeScript rules and database queries.
2. Implement monetary aggregation and tax breakdown calculations using integer minor units (paise/cents via `Math.round(amount * 100)`) in `src/utils/businessLogic.ts`.

## Consequences
- **Data Integrity**: Prevents floating-point rounding drift (`0.1 + 0.2`) across Command Center profitability summaries and tax totals.
- **Auditability**: Every calculation is unit-tested via `node:test` and yields identical outputs across views.
