# TambeOS — Deployment & Continuity Guide (`DEPLOYMENT_GUIDE.md`)

## 1. Prerequisites
- Node.js 22+ and npm dependencies installed (`npm install`).
- Firebase configuration present in `firebase-applet-config.json` (project `gen-lang-client-0692532521`, Firestore DB `ai-studio-f4f57d5e-bc8c-45c4-9acd-9ca929e3c146`).

## 2. Pre-Release Governance Gate (Part 28.8)
Before any production release or rule deployment:
1. Run `npx eslint DRAFT_firestore.rules firestore.rules`.
2. Run all `node:test` suites (`firestore.rules.test.ts`, `src/utils/businessLogic.test.ts`, `src/utils/permissions.test.ts`).
3. Run `npm run lint` (`tsc --noEmit`) and `npm run build`.
4. Deploy updated `firestore.rules` to Firebase before publishing frontend assets.
5. Verify `/robots.txt`, `/sitemap.xml`, `_headers`, and `_redirects` resolve cleanly in `dist/`.

## 3. Hosting & Security Headers
- Static SPA build output in `dist/` with SPA fallback routing (`public/_redirects`) and CSP/HSTS/X-Frame headers (`public/_headers`) prepared for Netlify (`https://tambeos.netlify.app/`).

## 4. Rollback Procedure
- Retain previous `firestore.rules` revisions in source control (`DRAFT_firestore.rules` synchronized with `firestore.rules`).
- In case of security or schema regression, revert the rules commit, re-lint, and redeploy rules immediately before rolling back static bundle artifacts.
