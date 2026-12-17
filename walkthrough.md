# TambeOS Architecture, SEO & Security Walkthrough

# Security Summary

**Reviewed Files**: 22  
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Pending Member Access | `firestore.rules` | 57 | Membership check used `exists()` without checking `status == 'active'`, allowing invited users to read org records before activation. | High | Fixed | Updated `isOrgMember(orgId)` and `organizations/{orgId}` `allow get` to require `status == 'active'`, leaving invited users access only to their own membership doc. |
| Public Config Scope | `firestore.rules` | 287 | `/platformConfig/{configId}` allowed `get` for any valid ID instead of only the public configuration doc. | Medium | Fixed | Restricted `allow get` strictly to `configId == 'public' || isAdmin()`. |
| Paid Invoice Deletion | `firestore.rules` | 462 | Paid invoices were locked against `update`, but non-admin owners could still delete a finalized paid invoice. | Medium | Fixed | Restricted non-admin `delete` to `existing().status != 'paid'`. |
| Owner Role Guard | `firestore.rules` | 362 | Adding or updating organization members did not explicitly forbid assigning `orgRole: 'owner'` to additional accounts. | Medium | Fixed | Added `incoming().orgRole != 'owner'` checks on non-admin member writes and protected the owner member doc against non-admin deletion. |
| Weak ID Generation | `src/lib/firestoreService.ts` | 38 | Document IDs relied on `Math.random().toString(36)` instead of cryptographic randomness. | Low | Fixed | Switched to `generateSecureId()` backed by `crypto.randomUUID()` / `crypto.getRandomValues()`. |
| Client Write Throttling & Field Allowlists | `src/lib/firestoreService.ts` | 226 | No client-side burst throttling or subcollection update key allowlists constrained outgoing Firestore writes or auth popups. | Medium | Fixed | Added sliding-window burst rate limiting (`src/utils/rateLimit.ts`), document ID path validation, and per-subcollection `ALLOWED_UPDATE_FIELDS` allowlisting. |
| Browser HTTP Security Headers & CSP | `public/_headers` | 1 | Production Netlify headers lacked a Content Security Policy, `X-Frame-Options`, COOP popup configuration, and `X-Robots-Tag` protections on `/app` and `/auth`. | Medium | Fixed | Configured strict CSP, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Cache-Control`, and `X-Robots-Tag: noindex, nofollow, noarchive` in both `public/_headers` and `netlify.toml`. |
| Firebase App Check Integration | `src/lib/firebase.ts` | 14 | Client SDK had no App Check initialization hook for reCAPTCHA v3 abuse protection. | Low | Needs Follow-Up | Added automatic `initializeAppCheck` using `VITE_FIREBASE_APPCHECK_SITE_KEY` or `firebase-applet-config.json` `recaptchaSiteKey` once enabled in Firebase Console. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Tenant Data Isolation | `firestore.rules` | All business subcollections live under `/organizations/{orgId}` and require verified identity (`email_verified == true` for writes) plus active organization membership or ownership. |
| Error Sanitization | `src/lib/firebase.ts`, `src/components/ErrorBoundary.tsx` | User-facing error banners pass through `getReadableFirestoreError` so internal metadata, UIDs, and stack traces never display to end users. |
| Immutable Audit Trail | `firestore.rules` | `/organizations/{orgId}/auditLogs/{logId}` blocks all client `update` and `delete` calls (`allow update, delete: if false;`). |
| Input Validation & Safe Rendering | `src/utils/businessLogic.ts`, `src/components/*.tsx` | Strict length/format checks validate form submissions; JSX renders text via React escaping without raw HTML injection or `eval`. |

## PoC Verification

### Pending Invited Member Reading Organization Subcollections

#### Summary
| Field | Value |
|---|---|
| Issue Type | Over-Permissive Membership Read Check |
| Impact | High |
| Affected File | `firestore.rules:57` |
| Test Scenario | User B (`status: 'invited'`, not yet `'active'`) requests `GET /organizations/org_a/invoices/inv_1`. |

#### How It Was Fixed
Updated `isOrgMember(orgId)` to require `get(.../members/$(request.auth.uid)).data.status == 'active'` whenever the caller is not the organization owner.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Signed-in User B sends read request for `/organizations/org_a/invoices/inv_1` | Enters `match /invoices/{invoiceId}` `allow get` |
| 2 | Evaluates `isOrgMember('org_a')` at `firestore.rules:57` | `isOrgOwner('org_a')` is false; inspects `members/$(uid).data.status` |
| 3 | Member document has `status == 'invited'` (`!= 'active'`) | **Handled Safely — `PERMISSION_DENIED`** |

#### Conclusion
**Fix Verified** - Pending or unactivated invited accounts cannot read organization customer, finance, or audit records.

---

### Unconstrained Subcollection Update Payload & Oversized ID Path Probe

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Update Field Keys & Path Identifier Format |
| Impact | Medium |
| Affected File | `src/lib/firestoreService.ts:44` |
| Test Scenario | Caller passes `{ id: '../admin', orgId: 'hijacked', status: 'paid' }` into `updateOrgRecord(orgId, 'invoices', '../admin', ...)`. |

#### How It Was Fixed
Added `assertSafeId` validation against `^[a-zA-Z0-9_-]{1,128}$` before referencing Firestore paths and stripped non-allowlisted fields via `sanitizeAllowedUpdates` before issuing `updateDoc`, backed server-side by Firestore `isValidId` and `affectedKeys().hasOnly(...)` rules.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Call enters `updateOrgRecord` at `src/lib/firestoreService.ts:340` | Reaches `assertSafeId` check |
| 2 | `isSafeDocumentId('../admin')` returns `false` | Throws `'Invalid record identifier.'` immediately |
| 3 | Even for a valid ID, `sanitizeAllowedUpdates` strips `id`/`orgId` keys | **Handled Safely — Path Rejected & Immutable Fields Stripped** |

#### Conclusion
**Fix Verified** - Path traversal characters and unexpected shadow keys are blocked at both the client service boundary and Firestore security rules.
