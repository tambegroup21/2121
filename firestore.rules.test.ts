import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const draftContent = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');

test('firestore.rules and DRAFT_firestore.rules stay synchronized and enforce Dirty Dozen invariants', () => {
  assert.equal(rulesContent, draftContent);

  // 1. Rules v2 and global deny catch-all
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);

  // 2. Verified email & admin check
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /tambegroup21@gmail\.com/);

  // 3. Path variable hardening
  assert.match(rulesContent, /function isValidId\(id\)/);

  // 4. Tenant isolation master gate on subcollections requires active status
  assert.match(rulesContent, /function isOrgMember\(orgId\)[\s\S]*?\.data\.status == 'active'/);
  assert.match(rulesContent, /existing\(\)\.ownerId == request\.auth\.uid/);

  // 5. Immutable audit logs
  assert.match(rulesContent, /match \/auditLogs\/\{logId\}[\s\S]*?allow update, delete: if false;/);

  // 6. Terminal state locking on paid invoices (update + non-admin delete)
  assert.match(rulesContent, /existing\(\)\.status != 'paid'/);
  assert.match(rulesContent, /allow delete:[\s\S]*?existing\(\)\.status != 'paid'/);

  // 7. Public platformConfig restricted to public doc or admins
  assert.match(rulesContent, /match \/platformConfig\/\{configId\}[\s\S]*?configId == 'public' \|\| isAdmin\(\)/);

  // 8. No blanket list reads
  assert.doesNotMatch(rulesContent, /allow list:\s*if\s*isSignedIn\(\)\s*;/);

  // 9. Atomic batch org creation support using existsAfter/getAfter
  assert.match(rulesContent, /function isOrgOwnerAfter\(orgId\)/);
  assert.match(rulesContent, /existsAfter\(/);
  assert.match(rulesContent, /getAfter\(/);

  // 10. Role-based write gating blocking viewer/invited mutations and preventing owner spoofing
  assert.match(rulesContent, /function isOrgWriter\(orgId\)/);
  assert.match(rulesContent, /function isOrgManagerOrOwner\(orgId\)/);
  assert.match(rulesContent, /orgRole in \['owner', 'manager', 'staff'\]/);
  assert.match(rulesContent, /incoming\(\)\.orgRole != 'owner'/);

  // 11. Client subscription self-activation guard (prevents setting 'active' directly without admin)
  assert.match(rulesContent, /incoming\(\)\.subscriptionStatus in \['free', 'trialing'\]/);
  assert.match(rulesContent, /incoming\(\)\.subscriptionStatus in \['free', 'trialing', 'canceled'\] \|\| incoming\(\)\.subscriptionStatus == existing\(\)\.subscriptionStatus/);

  // 12. Auth token email consistency and verified-user org helpers
  assert.match(rulesContent, /function isOrgOwner\(orgId\)\s*\{\s*return isVerifiedUser\(\)/);
  assert.match(rulesContent, /function isOrgMember\(orgId\)\s*\{\s*return isVerifiedUser\(\)/);
  assert.match(rulesContent, /incoming\(\)\.email == request\.auth\.token\.email/);
  assert.match(rulesContent, /incoming\(\)\.actorEmail == request\.auth\.token\.email/);

  // 13. Admin allowlist schema guard
  assert.match(rulesContent, /function isValidAdminRecord\(data, adminUid\)/);
  assert.match(rulesContent, /adminUid != request\.auth\.uid/);
});
