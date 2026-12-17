# TambeOS — Changelog (`CHANGELOG.md`)

## [2026-12-16] — Part 29 Signature Visual Experience, Liquid Glass & Motion Engineering
### Added
- Centralized Liquid Glass, Glassmorphism, radius scale, and OS motion tokens in `src/index.css` and `src/utils/theme.ts` (with `src/utils/theme.test.ts` unit coverage).
- Persistent Light/Dark theme switcher (`tambeos_theme` in `localStorage`) wired across `LandingPage`, `WorkspaceShell`, and Command Palette.
- Compositor-only route, tab, modal, and mobile drawer transitions (`--ease-os-settle`, `--ease-os-spring`), `prefers-reduced-motion` safeguards, `@supports not (backdrop-filter: ...)` fallbacks, and geometry-matched workspace skeleton loader.
- Deferred universal/palette search (`useDeferredValue`), Escape-key overlay dismissal, and `busyAction` duplicate-submission guards across all operational forms.

### Fixed
- Adjusted mobile workspace drawer backdrop scrim (`z-40`) and aside (`z-50 lg:z-20`) stacking over sticky header controls and expanded Command Palette scroll container (`max-h-[70vh]`).

## [2026-12-16] — Project Infinity Incremental Hardening & Governance
### Added
- Explicit RBAC matrix & effective role utilities (`src/utils/permissions.ts`, `src/utils/permissions.test.ts`).
- `updateOrgMemberRole` in `src/lib/firestoreService.ts` with atomic `permission.role_updated` audit trail entries.
- Integer minor-unit monetary arithmetic (`toMinorUnits`, `fromMinorUnits`, `addMonetaryAmounts`, `computeTaxBreakdown`), `computeProfitabilitySummary`, and `computeOperationalMetrics` in `src/utils/businessLogic.ts`.
- Global Command Palette (`Ctrl/Cmd + K` & `Quick Jump`) and Command Center Profitability Snapshot in `src/components/WorkspaceShell.tsx`.
- Part 28 repository governance documentation suite (`PROJECT_STATUS.md`, `IMPLEMENTATION_CHECKLIST.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY_MODEL.md`, `DESIGN_SYSTEM.md`, `TESTING_STRATEGY.md`, `DEPLOYMENT_GUIDE.md`, `KNOWN_ISSUES.md`, `TECHNICAL_DEBT.md`, `DECISION_RECORDS/`).

### Fixed
- Fixed atomic organization onboarding `Missing or insufficient permissions.` error by adding `isOrgOwnerAfter(orgId)` (`existsAfter`/`getAfter`) in `DRAFT_firestore.rules` & `firestore.rules`, ensuring `ensureUserProfile` runs before batch updates, and formatting Firestore errors cleanly via `getReadableFirestoreError`.
- Enforced database-level write isolation blocking `viewer` and `invited` members (`isOrgWriter`, `isOrgManagerOrOwner`).
