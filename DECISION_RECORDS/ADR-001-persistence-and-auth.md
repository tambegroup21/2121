# ADR-001: Firebase Auth & Cloud Firestore Persistence Architecture

- **Status**: Accepted
- **Date**: 2026-12-16

## Context
TambeOS requires isolated multi-tenant workspaces, verified user authentication, and strict role-based security rules deployable directly within the AI Studio web environment.

## Decision
Use Firebase Authentication (Google Sign-In via `signInWithPopup`) paired with Cloud Firestore Enterprise (`ai-studio-f4f57d5e-bc8c-45c4-9acd-9ca929e3c146`) and strict Eight-Pillar `firestore.rules` scoped under `/organizations/{orgId}/...`.

## Alternatives Considered
1. `localStorage` only: Rejected for authenticated cloud workspaces because multi-device persistence, tenant isolation, and Super Admin governance require a cloud database.
2. External unprovisioned backend DB: Deferred until dedicated Node/PostgreSQL infrastructure and secret management are provisioned.

## Consequences
- **Security**: All client reads/writes pass directly through verified Firestore Security Rules with zero hardcoded secrets.
- **Cost & Performance**: Queries are bounded with `limit(...)`; future growth requires cursor pagination and `collectionGroup('members')` indexing for non-owner team logins.
