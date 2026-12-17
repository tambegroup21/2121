# ADR-002: Atomic Batch Provisioning Rules (`existsAfter` / `getAfter`) & Role Write Gating

- **Status**: Accepted
- **Date**: 2026-12-16

## Context
Workspace onboarding (`createWorkspaceFromOnboarding`) creates an organization document alongside its initial owner membership, starter workflow rule, audit log, and user profile link in one atomic `writeBatch`. Rules using pre-batch `exists()` / `get()` rejected initial subcollection creates because the parent organization did not exist before batch commit. Additionally, `viewer` members previously shared `isOrgMember` write permissions.

## Decision
1. Add `isOrgOwnerAfter(orgId)` using `existsAfter(...)` and `getAfter(...)` verifying post-batch `ownerId == request.auth.uid` on `create` rules for `members` and initial org subcollections.
2. Introduce `isOrgWriter(orgId)` (`status == 'active'` and `orgRole in ['owner', 'manager', 'staff']`) and `isOrgManagerOrOwner(orgId)` (`orgRole in ['owner', 'manager']`) to block `viewer` and `invited` mutations at the database layer.

## Consequences
- **Security**: Eliminates orphan writes and blocks viewer/invited privilege bypasses at the database layer without weakening tenant isolation.
- **Reliability**: Atomic onboarding succeeds consistently for both ordinary users and Super Admins on first signup.
