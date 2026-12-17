# TambeOS — Authorization & Security Model (`SECURITY_MODEL.md`)

## 1. Authentication vs. Authorization
- **Authentication**: Handled by Firebase Auth (Google OAuth popup). Mutating operations require `request.auth != null` and `request.auth.token.email_verified == true`.
- **Authorization**: Enforced independently in `firestore.rules` (database layer) and mirrored in `src/utils/permissions.ts` (UI layer). Frontend controls never replace database rules.

## 2. Role-Based Access Control (RBAC) Matrix
| Role | Read Org Data | Create / Edit Operational Records | Delete Operational Records | Create Workflows / Approve Invoices | Manage Team Roles & Billing |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Owner** (`ownerId` or `orgRole == 'owner'`) | Yes | Yes | Yes | Yes | Yes |
| **Manager** (`active`, `orgRole == 'manager'`) | Yes | Yes | Yes (non-finance/ticket) | Yes | Limited (cannot change Owner or billing) |
| **Staff** (`active`, `orgRole == 'staff'`) | Yes | Yes | No | No | No |
| **Viewer** (`orgRole == 'viewer'`) | Yes | **Blocked in Firestore Rules** | **Blocked in Firestore Rules** | **Blocked in Firestore Rules** | No |
| **Invited / Suspended** (`status != 'active'`) | Owner-restricted | **Blocked in Firestore Rules** | **Blocked in Firestore Rules** | **Blocked in Firestore Rules** | No |

## 3. Hardened Firestore Eight Pillars
1. **Default Deny Catch-All**: `match /{document=**} { allow read, write: if false; }`.
2. **PII Isolation**: `/users/{userId}` restricts `get` to `isOwner(userId) || isAdmin()`, and `list` to `isAdmin()`.
3. **Path Variable Hardening**: `isValidId()` enforces `^[a-zA-Z0-9_-]+$` and max 128 chars.
4. **Anti-Update-Gap**: Every `create` and `update` invokes `isValid[Entity]()` plus `diff(existing()).affectedKeys().hasOnly(...)` and immutable key checks (`id`, `orgId`, `ownerId`, `createdBy`, `createdAt`).
5. **Temporal Integrity**: `createdAt == request.time` and `updatedAt == request.time`.
6. **Atomic Batch Provisioning**: New organizations + initial `members`/`workflows`/`auditLogs` verify `isOrgOwnerAfter(orgId)` using `existsAfter`/`getAfter`.
7. **Terminal State Locking**: Paid invoices (`existing().status == 'paid'`) reject client updates.
8. **Permission Audit Trail**: Role updates via `updateOrgMemberRole` atomically append `permission.role_updated` entries to `organizations/{orgId}/auditLogs`.
