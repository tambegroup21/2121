import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');

test('Dirty Dozen & Eight Pillars structural invariants are enforced in rules', () => {
  // 1. Rules v2 and global deny catch-all
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);

  // 2. Verified email & admin check
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /tambegroup21@gmail\.com/);

  // 3. Path variable hardening
  assert.match(rulesContent, /function isValidId\(id\)/);

  // 4. Tenant isolation master gate on subcollections
  assert.match(rulesContent, /isOrgMember\(orgId\)/);
  assert.match(rulesContent, /existing\(\)\.ownerId == request\.auth\.uid/);

  // 5. Immutable audit logs
  assert.match(rulesContent, /match \/auditLogs\/\{logId\}[\s\S]*?allow update, delete: if false;/);

  // 6. Terminal state locking on paid invoices
  assert.match(rulesContent, /existing\(\)\.status != 'paid'/);

  // 7. No blanket list reads
  assert.doesNotMatch(rulesContent, /allow list:\s*if\s*isSignedIn\(\)\s*;/);

  // 8. Atomic batch org creation support using existsAfter/getAfter
  assert.match(rulesContent, /function isOrgOwnerAfter\(orgId\)/);
  assert.match(rulesContent, /existsAfter\(/);
  assert.match(rulesContent, /getAfter\(/);

  // 9. Role-based write gating blocking viewer/invited mutations
  assert.match(rulesContent, /function isOrgWriter\(orgId\)/);
  assert.match(rulesContent, /function isOrgManagerOrOwner\(orgId\)/);
  assert.match(rulesContent, /orgRole in \['owner', 'manager', 'staff'\]/);
});
