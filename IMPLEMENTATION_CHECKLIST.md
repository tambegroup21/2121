# TambeOS — Persistent Implementation Checklist

Statuses follow Part 28.2 strictly: `Not Started` | `In Progress` | `Implemented` | `Testing` | `Verified` | `Blocked` | `Deferred`.

## Core Platform & Foundation (Parts 1–18)
| Area | Feature | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| Marketing & SEO | Landing page, Industries catalog, Pricing, Support, Innovation Lab | Verified | `LandingPage.tsx`, `sitemap.xml`, `robots.txt` |
| Pricing & Trial | 5-tier INR-first pricing, 6 currencies, 20% annual discount, 30-day trial + non-destructive Free downgrade | Verified | `src/data/plans.ts`, `businessLogic.test.ts` |
| Industry Engine | 43+ industry labels & 31 blueprint templates with terminology & compliance notices | Verified | `src/data/industries.ts`, `businessLogic.test.ts` |
| Authentication | Google Sign-In (`signInWithPopup`), explicit Unsaved Preview Mode separation | Verified | `src/lib/firebase.ts`, `AuthOnboarding.tsx` |
| Workspace Modules | CRM, Projects/Tasks, Finance (Invoices/Quotes/Expenses + paid lock), Inventory, Appointments, Workflows, Tickets | Verified | `WorkspaceShell.tsx`, `firestoreService.ts` |
| Data Portability | Tenant JSON bundle (`tambeos-portability-v1`) & escaped CSV exports | Verified | `businessLogic.ts`, `businessLogic.test.ts` |
| Personal -> Business | Add isolated business organization alongside personal workspace | Implemented | `handlePersonalToBusinessTransition` |
| Super Admin | Email-verified (`tambegroup21@gmail.com`) summary, pricing overrides & announcement config | Implemented | `firestore.rules`, `WorkspaceShell.tsx` |

## Enterprise Expansion (Parts 19–28)
| Part | Capability | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| Part 19 | Normalized Firestore multi-tenant blueprint & schema docs (`DATABASE_SCHEMA.md`, `firebase-blueprint.json`) | Verified | `firebase-blueprint.json`, `DATABASE_SCHEMA.md` |
| Part 19 | Branches, locations, departments & multi-region archival jobs | Not Started | Planned incremental phase |
| Part 20 | RBAC permission matrix (`owner`, `manager`, `staff`, `viewer`) + Firestore `isOrgWriter` / `isOrgManagerOrOwner` | Verified | `permissions.ts`, `permissions.test.ts`, `firestore.rules` |
| Part 20 | Permission change audit log (`permission.role_updated`) | Implemented | `updateOrgMemberRole` in `firestoreService.ts` |
| Part 20 | Invitation emails, expiration tokens, & session revocation | Not Started | Planned incremental phase |
| Part 21 | REST API v1 & Webhook delivery engine | Not Started | Documented target conventions in `API_DOCUMENTATION.md` |
| Part 21 | Integration Marketplace (Google Workspace, Microsoft 365, Payments) | Not Started | Deferred until OAuth & webhook backend routes are built |
| Part 22 | Multi-currency (6 currencies) & timezone-aware org configuration | Verified | `plans.ts`, `AuthOnboarding.tsx` |
| Part 22 | Integer minor-unit monetary arithmetic & tax calculation | Verified | `businessLogic.ts`, `businessLogic.test.ts` |
| Part 22 | Full multi-language `i18n` translation bundles | Not Started | Currently English UI + regional currency/terminology |
| Part 23 | Deterministic Financial Profitability & Operational KPIs | Verified | `computeProfitabilitySummary`, `computeOperationalMetrics` |
| Part 23 | Drag-and-drop custom Report/Dashboard Builder with PDF export | In Progress | SVG relationship topology exists; custom report builder pending |
| Part 24 | Global Command Palette (`Ctrl/Cmd+K`) + Universal Search | Verified | `WorkspaceShell.tsx` |
| Part 24 | Bulk multi-row selection, undo stack, and WCAG 2.2 AA audit | In Progress | Alert wrapping & `aria-label` enforced; bulk edit pending |
| Part 25 | Cross-module workflow rules & run counter | Verified | `workflows` subcollection & `evaluateTriggeredWorkflows` |
| Part 25 | Visual branching builder & multi-step Approval Engine | Not Started | Planned incremental phase |
| Part 26 | Structured Firestore error diagnostics & ErrorBoundary | Verified | `firebase.ts`, `ErrorBoundary.tsx` |
| Part 26 | External APM / incident status feed | Not Started | Intentionally omitted to avoid fabricated health telemetry |
| Part 27 | Explicit-consent 30-day trial + server/rule entitlement guards | Verified | `firestore.rules`, `WorkspaceShell.tsx` |
| Part 27 | Payment gateway webhook reconciliation (Razorpay/Stripe) | Not Started | Requires backend webhook endpoints |
| Part 28 | Repository governance suite (`PROJECT_STATUS.md`, ADRs, etc.) | Verified | Root docs + `DECISION_RECORDS/` |
