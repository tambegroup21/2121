# TambeOS Architecture, SEO & Security Walkthrough

# Security Summary

**Reviewed Files**: 26  
**Issues Resolved**: 12

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Client Subscription Self-Activation | `firestore.rules` | 334 | Non-admin organization owners could pass `subscriptionStatus: 'active'` on `create` or `update` directly via SDK calls. | High | Fixed | Constrained non-admin `create` to `free`/`trialing` and non-admin `update` to `free`/`trialing`/`canceled` or keeping `existing().subscriptionStatus` unchanged, backed by client guard in `src/lib/firestoreService.ts`. |
| Spreadsheet CSV Formula Injection | `src/utils/businessLogic.ts` | 155 | Customer CSV export quoted delimiters and newlines but passed raw strings starting with `=`, `+`, `-`, `@`, `\t`, or `\r`. | High | Fixed | Prefixed non-numeric values beginning with formula trigger characters or leading tabs/returns with `'` before CSV quoting, keeping numeric fields intact. |
| Pending Member Access | `firestore.rules` | 57 | Membership check used `exists()` without checking `status == 'active'`, allowing invited users to read org records before activation. | High | Fixed | Updated `isOrgMember(orgId)` and `organizations/{orgId}` `allow get` to require `status == 'active'`, leaving invited users access only to their own membership doc. |
| Unverified Tenant Reads & Email Spoofing | `firestore.rules` | 45 | Organization read helpers checked `isSignedIn()`, and `/users` / `/auditLogs` did not compare document email against `request.auth.token.email`. | Medium | Fixed | Switched tenant read/write helpers to `isVerifiedUser()`, added `incoming().email == request.auth.token.email` on `/users` create, and enforced `incoming().actorEmail == request.auth.token.email` on audit log writes. |
| Admin Allowlist & Org Update Allowlist | `firestore.rules`, `src/lib/firestoreService.ts` | 273, 77 | `/admins/{adminUid}` lacked field schema validation and `updateOrganizationSettings` spread raw partial objects without key allowlisting. | Medium | Fixed | Added `isValidAdminRecord` schema validation and `adminUid != request.auth.uid` delete protection; added `sanitizeOrganizationUpdates` allowlisting in `firestoreService.ts`. |
| Public Config Scope | `firestore.rules` | 296 | `/platformConfig/{configId}` allowed `get` for any valid ID instead of only the public configuration doc. | Medium | Fixed | Restricted `allow get` strictly to `configId == 'public' || isAdmin()`. |
| Paid Invoice Deletion | `firestore.rules` | 476 | Paid invoices were locked against `update`, but non-admin owners could still delete a finalized paid invoice. | Medium | Fixed | Restricted non-admin `delete` to `existing().status != 'paid'`. |
| Owner Role Guard | `firestore.rules` | 380 | Adding or updating organization members did not explicitly forbid assigning `orgRole: 'owner'` to additional accounts. | Medium | Fixed | Added `incoming().orgRole != 'owner'` checks on non-admin member writes and protected the owner member doc against non-admin deletion. |
| Module Input Validation & Uncaught Currency Save | `src/components/WorkspaceShell.tsx`, `src/components/AuthOnboarding.tsx` | 501, 2185 | Inventory, Appointment, Workflow, Ticket, and Member handlers lacked length/email validators, and currency `onChange` lacked `try/catch`. | Medium | Fixed | Added `validateInventoryInput`, `validateAppointmentInput`, `validateWorkflowInput`, `validateTicketInput`, and `validateMemberInput` and wrapped settings currency update in `try/catch`. |
| Weak ID Generation & Write Throttling | `src/lib/firestoreService.ts`, `src/utils/rateLimit.ts` | 16 | Document IDs relied on `Math.random().toString(36)` and client writes had no burst throttling. | Low | Fixed | Switched to `generateSecureId()` backed by `crypto.randomUUID()` / `crypto.getRandomValues()` and added UI burst throttling + path ID checks. |
| Browser HTTP Security Headers & CSP | `public/_headers`, `netlify.toml` | 1 | Missing strict CSP, `X-Frame-Options`, `Origin-Agent-Cluster`, `X-Permitted-Cross-Domain-Policies`, and `X-Robots-Tag` protections on `/app`, `/auth`, and `/admin`. | Medium | Fixed | Configured strict CSP, HSTS, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Origin-Agent-Cluster: ?1`, `X-Permitted-Cross-Domain-Policies: none`, `Cache-Control`, and `X-Robots-Tag: noindex, nofollow, noarchive`. |
| Firebase App Check Hook | `src/lib/firebase.ts` | 16 | Client SDK had no App Check initialization hook for reCAPTCHA v3 abuse protection. | Low | Needs Follow-Up | Added `initializeAppCheck` using `VITE_FIREBASE_APPCHECK_SITE_KEY` or `firebase-applet-config.json` `recaptchaSiteKey` (requires enabling and enforcing App Check in Firebase Console). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Tenant Data Isolation | `firestore.rules` | All business subcollections live under `/organizations/{orgId}` and require verified identity (`email_verified == true`) plus active organization membership or ownership. |
| Error Sanitization | `src/lib/firebase.ts`, `src/components/ErrorBoundary.tsx` | User-facing error banners pass through `getReadableFirestoreError` so internal metadata, UIDs, and stack traces never display to end users. |
| Immutable Audit Trail | `firestore.rules` | `/organizations/{orgId}/auditLogs/{logId}` blocks all client `update` and `delete` calls (`allow update, delete: if false;`) and binds `actorUid` + `actorEmail` to the verified token. |
| Input Validation & Safe Rendering | `src/utils/businessLogic.ts`, `src/components/*.tsx` | Strict length/format checks validate form submissions and CSV exports; JSX renders text via React escaping without raw HTML injection or `eval`. |

## PoC Verification

### 1. Client Self-Activation of Paid Subscription Status
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthorized Entitlement Escalation |
| Impact | High |
| Affected File | `firestore.rules:334`, `src/lib/firestoreService.ts:77` |
| Test Scenario | Authenticated non-admin owner sends `updateDoc(/organizations/org_a, { planId: 'enterprise', subscriptionStatus: 'active' })` bypassing billing checkout. |

#### How It Was Fixed
Added a rule condition blocking non-admin organization writes where `subscriptionStatus` attempts to become `'active'` or `'past_due'`, limiting non-admin writes to `'free'`, `'trialing'`, `'canceled'`, or keeping the existing status untouched. Also enforced an explicit key allowlist and status check inside `sanitizeOrganizationUpdates`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Owner calls `updateOrganizationSettings` or sends direct SDK `update` with `subscriptionStatus: 'active'` | Client guard rejects non-free/trialing/canceled status; if bypassed, enters `match /organizations/{orgId}` `allow update` |
| 2 | Firestore evaluates `isAdmin()` (false) then checks `incoming().subscriptionStatus in ['free', 'trialing', 'canceled'] \|\| incoming().subscriptionStatus == existing().subscriptionStatus` | Expression evaluates to `false` because existing status was `'free'` |
| 3 | Request fails rule check | **Handled Safely — `PERMISSION_DENIED`** |

#### Conclusion
**Fix Verified** — Clients cannot self-activate paid subscriptions directly in Firestore without admin/backend settlement.

---

### 2. Spreadsheet Formula Injection in CRM CSV Export
#### Summary
| Field | Value |
|---|---|
| Issue Type | CSV Formula Execution |
| Impact | High |
| Affected File | `src/utils/businessLogic.ts:155` |
| Test Scenario | CRM customer record saved with `name: '=HYPERLINK("https://attacker.test","Open")'` is exported via **Export Customers CSV**. |

#### How It Was Fixed
Updated `buildCsvExport` to inspect every non-number exported value and prefix a leading single quote (`'`) whenever the value begins with tab, carriage return, or optional whitespace followed by `=`, `+`, `-`, or `@`, before performing RFC-4180 quote escaping.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `handleDownloadCustomersCsv` calls `buildCsvExport` with customer rows | `escape()` inspects `=HYPERLINK(...)` |
| 2 | `/^[\t\r]/.test(raw) \|\| /^\s*[=+\-@]/.test(raw)` matches `=` on a non-number value | Prefixes `'` → `"'=HYPERLINK(""https://attacker.test"",""Open"")"` |
| 3 | Spreadsheet application opens exported CSV | **Handled Safely — Rendered as literal text, not evaluated as formula** |

#### Conclusion
**Fix Verified** — Tested in `src/utils/businessLogic.test.ts` across `=`, `+`, `-`, `@`, `\t`, and leading-space payloads while keeping negative numeric values (`-42.5`) intact.

---

### 3. Pending Invited Member & Unverified Read Isolation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Over-Permissive Membership Read Check |
| Impact | High |
| Affected File | `firestore.rules:45` |
| Test Scenario | User B (`status: 'invited'`, or unverified token) requests `GET /organizations/org_a/invoices/inv_1`. |

#### How It Was Fixed
Updated `isOrgOwner`, `isOrgMember`, `isOrgWriter`, and `isOrgManagerOrOwner` to require `isVerifiedUser()` (`request.auth.token.email_verified == true`) and active membership status (`status == 'active'`).

#### Conclusion
**Fix Verified** — Verified in `firestore.rules.test.ts` and validated with `@firebase/eslint-plugin-security-rules`.
