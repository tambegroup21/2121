# Security Policy & Incident Response Runbook — TambeOS

Production URL: `https://tambeos.netlify.app/`

## 1. Architecture & Trust Boundaries

TambeOS is a client-rendered multi-tenant SaaS application built with React 19, Vite 8, TypeScript, Firebase Authentication (Google Sign-In), Cloud Firestore (Enterprise Edition), and Netlify static hosting.

- **Public Trust Zone**: Marketing landing pages, industry pages, pricing overview, `/robots.txt`, and `/sitemap.xml` (no private tenant data or secrets bundled in client JS).
- **Authenticated User Zone**: Verified Google Identity tokens (`request.auth.token.email_verified == true`) gated by Firebase Authentication and Firestore Security Rules.
- **Tenant Isolation Boundary**: `/organizations/{orgId}` and all tenant subcollections (`members`, `customers`, `tasks`, `invoices`, `inventory`, `appointments`, `workflows`, `tickets`, `auditLogs`). Every cross-tenant read or write is denied by default unless the caller is verified and holds an active membership or owner record for that `orgId`.
- **Platform Admin Boundary**: `/admins/{adminUid}` and `/platformConfig/{configId}` writes restricted to verified super-admin principals.

## 2. Security Controls Implemented in Code & Configuration

- **Firestore Security Rules (`firestore.rules`)**:
  - Default-deny catch-all (`allow read, write: if false;`).
  - Strict document ID validation (`^[a-zA-Z0-9_-]{1,128}$`).
  - Verified-email checks (`request.auth.token.email_verified == true`) on tenant access and writes.
  - Non-admin subscription self-activation guard (`subscriptionStatus` constrained to `free`/`trialing` on client create and `free`/`trialing`/`canceled`/unchanged on update).
  - Immutable `auditLogs` (`allow update, delete: if false;`), auth-token `email`/`actorEmail` consistency checks, and paid invoice modification/delete locks (`status != 'paid'`).
- **Spreadsheet Export Hardening (`src/utils/businessLogic.ts`)**:
  - CSV exports neutralize leading formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) on string fields to prevent formula execution in desktop spreadsheet apps while leaving numeric cells numeric.
- **Netlify Transport & Browser Headers (`public/_headers`, `netlify.toml`)**:
  - Strict `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `upgrade-insecure-requests`).
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Origin-Agent-Cluster: ?1`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Permissions-Policy`, and `X-Robots-Tag: noindex, nofollow, noarchive` on `/app`, `/auth`, and `/admin`.
- **Application-Layer Validation & Error Sanitization**:
  - Blueprint-aligned length/format checks across CRM, Tasks, Finance, Inventory, Appointments, Workflows, Tickets, and Team invites (`src/utils/businessLogic.ts`).
  - Safe error banner mapping (`getReadableFirestoreError`) preventing internal metadata, UIDs, or stack traces from rendering to end users.

## 3. Known Architecture Constraints (Requires Console / Infrastructure Setup)

Because TambeOS deploys as a static Vite SPA without a custom backend server:
1. **Rate Limiting**: Browser-side throttling (`src/utils/rateLimit.ts`) protects against accidental UI rapid-clicks only; it cannot block direct REST/SDK requests. Enforce **Firebase App Check (reCAPTCHA v3)** (`VITE_FIREBASE_APPCHECK_SITE_KEY`), **Firestore quota alerts**, and **Netlify/Cloudflare WAF rate limiting** in production.
2. **Payment Webhooks**: Client self-promotion to `subscriptionStatus: 'active'` is blocked in `firestore.rules`. Production paid checkouts must verify payment provider signatures via a trusted server/Cloud Function before setting `subscriptionStatus: 'active'`.
3. **Firebase Web API Key & OAuth Allowlist**: Configure HTTP referrer restrictions (`https://tambeos.netlify.app/*`) in Google Cloud Credentials and restrict Authorized Domains in Firebase Authentication Console to `tambeos.netlify.app` and `localhost` (dev only).

## 4. Reporting a Vulnerability

If you discover a security issue in TambeOS, please email **tambegroup21@gmail.com** with:
- Affected route, Firestore path, or component
- Safe reproduction steps or proof-of-concept
- Potential security impact

Please do not publicly disclose vulnerabilities or access/modify another tenant's data during testing.

## 5. Incident Response, Secret Rotation & Backup Recovery

1. **Triage & Containment**: Enable Firebase App Check enforcement if abuse spikes, disable affected accounts in Firebase Auth Console, and tighten `firestore.rules` immediately (`DeployRules` / `firebase deploy --only firestore:rules`).
2. **Credential & Key Rotation**: Rotate reCAPTCHA v3 / API keys in Google Cloud Console (`VITE_FIREBASE_APPCHECK_SITE_KEY` in Netlify environment variables) and trigger a fresh Netlify production build.
3. **Database Recovery**: Enable **Firestore Point-in-Time Recovery (PITR)** and scheduled Cloud Storage exports in Google Cloud Console for tenant recovery following accidental corruption or unauthorized deletion.
4. **Post-Incident Review**: Inspect immutable `/organizations/{orgId}/auditLogs` and Cloud Audit Logs, notify impacted tenant owners if PII was exposed, and add regression tests before closing.
