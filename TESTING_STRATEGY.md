# TambeOS — Testing Strategy (`TESTING_STRATEGY.md`)

## 1. Unit Tests (`node:test` via `npx --yes tsx --test`)
- **`src/utils/businessLogic.test.ts`**:
  - Multi-currency annual 20% discount calculations.
  - 30-day free trial expiry & non-destructive reminder states.
  - Plan entitlement caps and Super Admin overrides.
  - Cross-module universal search, CSV quote escaping, and `tambeos-portability-v1` JSON exports.
  - Validation synchronicity matching `firebase-blueprint.json` limits.
  - Integer minor-unit monetary arithmetic (`toMinorUnits`, `addMonetaryAmounts`, `computeTaxBreakdown`), `computeProfitabilitySummary`, and `computeOperationalMetrics`.
- **`src/utils/permissions.test.ts`**:
  - RBAC capability matrix across `owner`, `manager`, `staff`, `viewer`.
  - Effective role resolution excluding `invited` / unauthenticated users.
- **`firestore.rules.test.ts`**:
  - Structural verification of Eight Pillars, `isOrgOwnerAfter`, `isOrgWriter`, `isOrgManagerOrOwner`, terminal invoice locking, immutable audit logs, and email verification checks.

## 2. Static & Security Verification
- TypeScript typechecking: `npm run lint` (`tsc --noEmit`).
- Production bundle build: `npm run build` (`vite build`).
- Firestore rules security audit: `npx eslint DRAFT_firestore.rules firestore.rules`.

## 3. Browser E2E Verification
- Headless Chromium via `playwright-cli` checking desktop (`1440x900`) and mobile (`390x844`) viewports, DOM snapshots, interactive CRUD, Command Palette (`Ctrl/Cmd+K`), and zero uncaught console errors.
