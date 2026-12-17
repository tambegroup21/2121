import test from 'node:test';
import assert from 'node:assert/strict';
import { getIndustryById } from '../data/industries';
import { SEED_PREVIEW_DATA } from '../data/modulesCatalog';
import {
  buildWorkspaceExplorerEntries,
  createInitialHistory,
  goHistoryBack,
  goHistoryForward,
  pushHistoryTab,
  sortExplorerEntries,
} from './explorer';
import type { Organization } from '../types/tambeos';

test('explorer history supports push, back, forward, and truncates redo branch on new navigation', () => {
  let state = createInitialHistory('overview');
  state = pushHistoryTab(state, 'crm');
  state = pushHistoryTab(state, 'finance');
  assert.equal(state.stack[state.index], 'finance');

  state = goHistoryBack(state);
  assert.equal(state.stack[state.index], 'crm');

  // Navigating to a new tab trims stale forward history
  state = pushHistoryTab(state, 'inventory');
  assert.deepEqual(state.stack, ['overview', 'crm', 'inventory']);

  state = goHistoryBack(state);
  assert.equal(state.stack[state.index], 'crm');
  state = goHistoryForward(state);
  assert.equal(state.stack[state.index], 'inventory');
});

test('explorer entry builder & sorter preserve folder grouping and sort keys', () => {
  const industry = getIndustryById('salon-beauty');
  const org: Organization = {
    id: 'org_test',
    name: 'Salon Preview',
    workspaceType: 'business',
    industryId: industry.id,
    country: 'India',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    businessSize: 'small',
    ownerId: 'u1',
    planId: 'starter',
    billingCycle: 'monthly',
    subscriptionStatus: 'trialing',
    trialConsentAccepted: false,
    activeModules: industry.defaultModules,
  };

  const entries = buildWorkspaceExplorerEntries({
    activeOrg: org,
    industry,
    customers: SEED_PREVIEW_DATA.customers.map((c) => ({ ...c, orgId: org.id, createdBy: 'u1' })),
    tasks: SEED_PREVIEW_DATA.tasks.map((t) => ({ ...t, orgId: org.id, createdBy: 'u1' })),
    invoices: SEED_PREVIEW_DATA.invoices.map((i) => ({ ...i, orgId: org.id, createdBy: 'u1' })),
    inventory: SEED_PREVIEW_DATA.inventory.map((i) => ({ ...i, orgId: org.id, createdBy: 'u1' })),
    appointments: SEED_PREVIEW_DATA.appointments.map((a) => ({ ...a, orgId: org.id, createdBy: 'u1' })),
    workflows: [
      {
        id: 'wf_test_1',
        orgId: org.id,
        name: industry.sampleWorkflow.name,
        triggerModule: industry.sampleWorkflow.triggerModule,
        triggerEvent: industry.sampleWorkflow.triggerEvent,
        actionModule: industry.sampleWorkflow.actionModule,
        actionDescription: industry.sampleWorkflow.actionDescription,
        enabled: true,
        runsCount: 4,
        createdBy: 'u1',
      },
    ],
    tickets: SEED_PREVIEW_DATA.tickets.map((t) => ({ ...t, orgId: org.id, createdBy: 'u1' })),
    members: [],
    auditLogs: [],
    revenueTotal: 48500,
    nowMs: 1791582180000,
  });

  assert.equal(entries.length, 12);
  const byName = sortExplorerEntries(entries, 'name', 'asc');
  // Folders precede JSON/doc entries
  assert.equal(byName[0].kind, 'folder');
  assert.equal(byName[byName.length - 1].kind !== 'folder', true);

  const bySizeDesc = sortExplorerEntries(entries, 'size', 'desc');
  assert.equal(bySizeDesc[0].id, 'dir-finance');
});
