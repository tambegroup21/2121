import test from 'node:test';
import assert from 'node:assert/strict';
import { getEffectiveOrgRole, hasPermission, listRoleCapabilities } from './permissions';

test('RBAC permission matrix restricts viewers to read-only and blocks billing/mutations', () => {
  assert.equal(hasPermission('viewer', 'customers', 'view'), true);
  assert.equal(hasPermission('viewer', 'customers', 'create'), false);
  assert.equal(hasPermission('viewer', 'invoices', 'delete'), false);
  assert.equal(hasPermission('viewer', 'billing', 'view'), false);

  assert.equal(hasPermission('staff', 'customers', 'create'), true);
  assert.equal(hasPermission('staff', 'customers', 'delete'), false);
  assert.equal(hasPermission('staff', 'invoices', 'approve'), false);

  assert.equal(hasPermission('manager', 'invoices', 'approve'), true);
  assert.equal(hasPermission('manager', 'billing', 'manage'), false);

  assert.equal(hasPermission('owner', 'billing', 'manage'), true);
  assert.equal(hasPermission('owner', 'team', 'manage'), true);
});

test('effective org role resolves owner, active members, and rejects invited/unknown users', () => {
  assert.equal(
    getEffectiveOrgRole({ uid: 'u1', ownerId: 'u1', members: [], isPreviewMode: false }),
    'owner',
  );
  assert.equal(
    getEffectiveOrgRole({
      uid: 'u2',
      ownerId: 'u1',
      members: [
        { uid: 'u2', email: 'm@co.in', displayName: 'Mgr', orgRole: 'manager', department: 'Ops', status: 'active' },
      ],
      isPreviewMode: false,
    }),
    'manager',
  );
  assert.equal(
    getEffectiveOrgRole({
      uid: 'u3',
      ownerId: 'u1',
      members: [
        { uid: 'u3', email: 'inv@co.in', displayName: 'Inv', orgRole: 'staff', department: 'Ops', status: 'invited' },
      ],
      isPreviewMode: false,
    }),
    null,
  );
  assert.equal(listRoleCapabilities('owner').length > 0, true);
});
