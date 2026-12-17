# TambeOS — Project Status (Single Source of Truth)

**Product**: TambeOS — *One Platform. Every Business. Infinite Possibilities.*
**Domain**: `https://tambeos.netlify.app/`
**Last Updated**: 2026-12-16
**Non-AI Policy**: Strictly deterministic software. Zero AI APIs, LLMs, chatbots, or AI agents.

## Active Runtime Stack
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **Authentication**: Firebase Authentication (Google Sign-In via `signInWithPopup`)
- **Primary Cloud Database**: Cloud Firestore Enterprise (`ai-studio-f4f57d5e-bc8c-45c4-9acd-9ca929e3c146` in project `gen-lang-client-0692532521`)
- **Authorization & Isolation**: Firestore Security Rules (`firestore.rules`, Eight Pillars hardened + `isOrgWriter` / `isOrgManagerOrOwner` RBAC + `existsAfter`/`getAfter` atomic batch checks)

## Current Session Milestone Summary
1. Fixed atomic onboarding batch provisioning permission denial (`existsAfter`/`getAfter` owner checks in `firestore.rules` + `ensureUserProfile` pre-batch guard) and added readable error formatting in UI alerts.
2. Enforced database-level write boundaries blocking `viewer` and `invited` members from mutating operational records (`isOrgWriter`, `isOrgManagerOrOwner`), plus `updateOrgMemberRole` with mandatory audit trail entries.
3. Added deterministic integer minor-unit monetary arithmetic (`toMinorUnits`, `fromMinorUnits`, `addMonetaryAmounts`, `computeTaxBreakdown`, `computeProfitabilitySummary`) and operational KPIs (`computeOperationalMetrics`).
4. Added Global Command Palette (`Ctrl/Cmd + K` and header `Quick Jump`) and Profitability Snapshot inside `WorkspaceShell`.
5. Established Part 28 Single Source of Truth repository governance docs and ADRs.
6. Completed Part 29 Signature Visual Experience: Liquid Glass & Glassmorphism CSS tokens (`@supports not` fallbacks & mobile blur tuning), rounded geometry scale, OS motion & `prefers-reduced-motion` curves, persistent Light/Dark theme (`src/utils/theme.ts`), geometry-matched skeleton loader, deferred search, and duplicate-submission locks.

## Known Constraints & Honest Status
- Paid checkout webhooks (Razorpay/Stripe) and third-party marketplace OAuth syncs are `Not Started`; subscription upgrades currently transition through an explicit-consent 30-day trial state without executing external card charges.
- Multi-branch/department row filtering and internationalization language packs beyond multi-currency/timezone localization are `Not Started` / `Deferred`.
