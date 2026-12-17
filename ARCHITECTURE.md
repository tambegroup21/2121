# TambeOS — System Architecture

## 1. Architectural Principles
- **Deterministic Business OS**: All workflows, financial math, search, and analytics execute deterministically without AI APIs, LLMs, or probabilistic agents.
- **Multi-Tenant Organization Isolation**: Every operational entity lives under `/organizations/{orgId}/...` and is guarded independently by Firestore Security Rules.
- **Preview vs. Persisted Boundary**: Unauthenticated visitors can explore an in-memory **Interactive Preview Mode (Unsaved)**. Cloud persistence only executes after verified Google Authentication.

## 2. Layered Structure
1. **Presentation Layer (`src/components/`)**:
   - Public marketing & discovery (`LandingPage`, `IndustriesPage`, `PricingPage`, `InnovationLabPage`, `SupportCenterPage`, `TopBar`).
   - Authentication & Smart Onboarding (`AuthOnboarding`).
   - Authenticated / Preview Workspace (`WorkspaceShell` with Command Palette, 12 modules, SVG Business Graph, Super Admin).
2. **Domain & Pure Logic Layer (`src/utils/`, `src/data/`)**:
   - `businessLogic.ts`: Minor-unit monetary arithmetic, tax breakdown, profitability, trial lifecycle math, plan entitlements, CSV/JSON portability exports, blueprint validation synchronicity, universal search.
   - `permissions.ts`: Role-Based Access Control matrix (`owner`, `manager`, `staff`, `viewer`) and effective role resolution.
   - `industries.ts`, `plans.ts`, `modulesCatalog.ts`: Typed catalog definitions.
3. **Persistence & Auth Layer (`src/lib/`)**:
   - `firebase.ts`: Initializes Firebase App, `getFirestore(app, firestoreDatabaseId)`, Google Auth popup, `handleFirestoreError`, and `getReadableFirestoreError`.
   - `firestoreService.ts`: Atomic batched onboarding (`writeBatch`), subcollection CRUD with mandatory audit log writes, role updates, and Super Admin queries.
4. **Database Security Layer (`firestore.rules`, `firebase-blueprint.json`)**:
   - Default-deny catch-all, strict field allowlists (`hasAll`/`hasOnly`), type & `.size()` bounds, regex ID validation, terminal invoice immutability (`status != 'paid'`), immutable audit logs, atomic `existsAfter`/`getAfter` org creation, and role-gated mutations (`isOrgWriter`, `isOrgManagerOrOwner`).
