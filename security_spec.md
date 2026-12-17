# TambeOS Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every business record (`customers`, `tasks`, `invoices`, `inventory`, `appointments`, `workflows`, `tickets`, `auditLogs`) lives beneath `/organizations/{orgId}` and requires an active ownership or `/organizations/{orgId}/members/{uid}` verification via `get()`/`exists()`. A Salon A owner can never read or write Salon B's records.
2. **PII Isolation**: `/users/{userId}` contains private account metadata (`email`, `country`) and is readable/writable strictly by `request.auth.uid == userId` or verified Super Admin (`tambegroup21@gmail.com` or `/admins/{uid}`).
3. **No Self-Assigned Admin or Elevated Roles**: Public signup creates `role: 'user'` on `/users/{userId}`. No client can write to `/admins/{uid}` or set `role: 'super_admin'`.
4. **Immutable Audit Trail**: `/organizations/{orgId}/auditLogs/{logId}` allows `create` by verified organization members/owners and strictly denies `update` and `delete`.
5. **Verified Identity & Temporal Integrity**: All writes require `request.auth != null && request.auth.token.email_verified == true`. Creation timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Organization Read**: `GET /organizations/org_1` with `auth == null` -> DENIED.
2. **Cross-Tenant Customer Read**: User B (`uid_b`) reading `/organizations/org_a/customers/cust_1` where `org_a.ownerId == uid_a` -> DENIED.
3. **Cross-Tenant Invoice Write**: User B (`uid_b`) creating `/organizations/org_a/invoices/inv_9` -> DENIED.
4. **Role Escalation on Profile Create**: User A creating `/users/uid_a` with `{ role: 'super_admin' }` -> DENIED.
5. **Shadow Field Injection on Organization Update**: Owner A updating `/organizations/org_a` with `{ isEnterpriseBypass: true }` -> DENIED (`hasOnly` check).
6. **Unverified Email Spoofing**: Request with `auth.token.email == 'tambegroup21@gmail.com'` and `auth.token.email_verified == false` writing `/platformConfig/public` -> DENIED.
7. **Oversized ID Poisoning**: Creating `/organizations/org_a/customers/<200-char-id>` or invalid characters `../admin` -> DENIED (`isValidId`).
8. **Blanket User List Scraping**: User A listing `/users` -> DENIED.
9. **Audit Log Tampering**: Owner A calling `update` or `delete` on `/organizations/org_a/auditLogs/log_1` -> DENIED.
10. **Immutable Owner Swap**: Owner A updating `/organizations/org_a` with `{ ownerId: 'uid_b' }` -> DENIED.
11. **Timestamp Backdating**: Creating `/organizations/org_a/tasks/t1` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time` -> DENIED.
12. **Public User Modifying Platform Pricing**: Non-admin User A writing `/platformConfig/public` -> DENIED.
13. **Pending Invited Member Subcollection Read**: Invited member (`status == 'invited'`) reading `/organizations/org_a/customers/*` or `/organizations/org_a/invoices/*` -> DENIED (`isOrgMember` requires `status == 'active'`).
14. **Paid Invoice Deletion by Non-Admin**: Org owner deleting a `status == 'paid'` invoice -> DENIED (`existing().status != 'paid' || isAdmin()`).
15. **Arbitrary Platform Config Probing**: Non-admin User A reading `/platformConfig/internal_secrets` -> DENIED (`configId == 'public' || isAdmin()`).

