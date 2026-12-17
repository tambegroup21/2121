# TambeOS — Service & API Documentation (`API_DOCUMENTATION.md`)

## 1. Current Client-to-Firestore Data Services (`src/lib/firestoreService.ts`)
TambeOS currently executes direct authenticated client-to-Firestore operations protected by `firestore.rules`. No public REST endpoints are deployed yet.

| Operation | Path / Query | Required Authorization | Purpose |
| :--- | :--- | :--- | :--- |
| `getPublicPlatformConfig()` | `GET platformConfig/public` | Public read (`isValidId`) | Fetches Super Admin announcements & plan overrides |
| `savePublicPlatformConfig(cfg)` | `SET platformConfig/public` | `isAdmin()` (`email_verified` + allowlist) | Publishes pricing overrides & system announcement |
| `ensureUserProfile(user)` | `GET/SET users/{uid}` | `isOwner(uid)` & `isVerifiedUser()` | Idempotent user record creation |
| `listUserOrganizations(uid)` | `LIST organizations where ownerId == uid` | `existing().ownerId == uid` | Loads owned workspaces (max 20) |
| `createWorkspaceFromOnboarding(params)` | Atomic `writeBatch` across `organizations`, `members`, `workflows`, `auditLogs`, `users` | `isVerifiedUser()` + `isOrgOwnerAfter(orgId)` | Provisions isolated workspace & audit trail |
| `loadOrganizationWorkspace(orgId)` | `LIST` 9 org subcollections (`limit(100)`) | `isOrgMember(orgId)` | Hydrates active tenant state |
| `addOrgRecord(...)` | Atomic `writeBatch` (`subcollection` + `auditLogs`) | `isOrgWriter(orgId)` (or `isOrgManagerOrOwner` for workflows) | Creates record + immutable audit entry |
| `updateOrgRecord(...)` | `UPDATE organizations/{orgId}/{sub}/{id}` | `isOrgWriter(orgId)` | Updates allowed mutable fields; paid invoices locked |
| `deleteOrgRecord(...)` | `DELETE organizations/{orgId}/{sub}/{id}` | `isOrgManagerOrOwner(orgId)` / `isOrgOwner(orgId)` | Removes record |
| `updateOrgMemberRole(...)` | Atomic `writeBatch` (`members/{uid}` + `auditLogs`) | `isOrgOwner(orgId)` | Updates RBAC role + writes permission audit history |
| `fetchSuperAdminSummary()` | `LIST users` + `LIST organizations` (`limit(100)`) | `isAdmin()` | Super Admin overview telemetry |

## 2. Planned REST & Webhook Standards (Part 21 — `Not Started`)
When server endpoints (`/api/v1/*`) are introduced in future phases:
- **Versioning**: URI prefix `/api/v1/...`.
- **Auth**: Firebase ID Token Bearer verification (`verifyIdToken`) + per-org RBAC checks.
- **Webhooks**: HMAC-SHA256 signed payloads (`X-TambeOS-Signature`), event IDs for idempotent dedupe, and exponential backoff delivery logs.
