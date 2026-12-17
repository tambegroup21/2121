import test from 'node:test';
import assert from 'node:assert/strict';
import { computePlanPrice } from '../data/plans';
import { getIndustryById } from '../data/industries';
import {
  addMonetaryAmounts,
  buildCsvExport,
  buildJsonExportBundle,
  checkPlanEntitlement,
  computeOperationalMetrics,
  computeProfitabilitySummary,
  computeTaxBreakdown,
  evaluateTriggeredWorkflows,
  getTrialSummary,
  toMinorUnits,
  universalSearch,
  validateAppointmentInput,
  validateCustomerInput,
  validateFinanceInput,
  validateInventoryInput,
  validateMemberInput,
  validateTaskInput,
  validateTicketInput,
  validateWorkflowInput,
} from './businessLogic';

test('annual billing applies 20% discount across INR and USD', () => {
  assert.equal(computePlanPrice(0, 'INR', 'monthly'), 0);
  assert.equal(computePlanPrice(249, 'INR', 'monthly'), 249);
  assert.equal(computePlanPrice(249, 'INR', 'annual'), 199);
  assert.equal(computePlanPrice(1000, 'USD', 'monthly'), 12);
  assert.equal(computePlanPrice(1000, 'USD', 'annual'), 9.6);
});

test('30-day free trial summary tracks days remaining and non-destructive expiry', () => {
  const now = new Date('2026-12-16T00:00:00Z');
  const active = getTrialSummary(
    {
      subscriptionStatus: 'trialing',
      trialStartedAt: '2026-12-01T00:00:00Z',
      trialEndsAt: '2026-12-31T00:00:00Z',
    },
    now,
  );
  assert.equal(active.isTrialing, true);
  assert.equal(active.daysRemaining, 15);
  assert.equal(active.isExpired, false);

  const expired = getTrialSummary(
    {
      subscriptionStatus: 'trialing',
      trialStartedAt: '2026-11-01T00:00:00Z',
      trialEndsAt: '2026-12-01T00:00:00Z',
    },
    now,
  );
  assert.equal(expired.isTrialing, false);
  assert.equal(expired.isExpired, true);
  assert.equal(expired.reminderLevel, 'expired');
});

test('plan entitlements enforce limits and allow admin overrides', () => {
  const freeBlocked = checkPlanEntitlement('free', 'customers', 25);
  assert.equal(freeBlocked.allowed, false);
  assert.equal(freeBlocked.limit, 25);

  const starterAllowed = checkPlanEntitlement('starter', 'customers', 250);
  assert.equal(starterAllowed.allowed, true);

  const overridden = checkPlanEntitlement('free', 'customers', 30, { free: { maxCustomers: 40 } });
  assert.equal(overridden.allowed, true);
});

test('universal search matches across multiple tenant modules', () => {
  const hits = universalSearch('kaveri', {
    customers: [{ id: 'c1', orgId: 'o1', name: 'Ananya', email: 'a@kaveri.in', phone: '', company: 'Kaveri', stage: 'active', value: 100, notes: '', createdBy: 'u1' }],
    tasks: [{ id: 't1', orgId: 'o1', project: 'Kaveri Launch', title: 'Setup', assignee: 'U1', priority: 'high', status: 'todo', dueDate: '2026-12-20', createdBy: 'u1' }],
    invoices: [],
    inventory: [],
    appointments: [],
    tickets: [],
  });
  assert.equal(hits.length, 2);
  assert.equal(hits[0].module, 'CRM');
  assert.equal(hits[1].module, 'Tasks');
});

test('CSV and JSON portability exports escape quotes and include org metadata', () => {
  const csv = buildCsvExport([{ name: 'A "Pro" Salon', value: 1500 }], ['name', 'value']);
  assert.equal(csv, 'name,value\n"A ""Pro"" Salon",1500');

  const bundle = JSON.parse(
    buildJsonExportBundle(
      {
        id: 'org_1',
        name: 'Tambe Salon',
        workspaceType: 'business',
        industryId: 'salon-beauty',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        businessSize: 'small',
        ownerId: 'u1',
        planId: 'starter',
        billingCycle: 'monthly',
        subscriptionStatus: 'trialing',
        trialConsentAccepted: false,
        activeModules: ['crm', 'appointments'],
      },
      { customers: [] },
    ),
  );
  assert.equal(bundle.schemaVersion, 'tambeos-portability-v1');
  assert.equal(bundle.organization.industryId, 'salon-beauty');
});

test('validation synchronicity blocks invalid payloads and empty required fields', () => {
  assert.ok(validateCustomerInput({ name: '', email: '', phone: '', company: '', value: 0, notes: '' }));
  assert.ok(validateCustomerInput({ name: 'Valid', email: 'bad-email', phone: '', company: '', value: 0, notes: '' }));
  assert.equal(validateCustomerInput({ name: 'Valid', email: 'ok@tambeos.in', phone: '', company: '', value: 500, notes: '' }), null);
  assert.ok(validateTaskInput({ project: '', title: 'Task' }));
  assert.ok(validateFinanceInput({ reference: 'INV-1', counterparty: 'Client', amount: -5 }));
});

test('industry switchboard and workflow rule matching', () => {
  const clinic = getIndustryById('healthcare-clinic');
  assert.equal(clinic.customerTerm, 'Patients');
  assert.ok(clinic.sensitiveComplianceNote);

  const triggered = evaluateTriggeredWorkflows(
    [
      { id: 'w1', orgId: 'o1', name: 'Rule 1', triggerModule: 'CRM', triggerEvent: 'Created', actionModule: 'Tasks', actionDescription: 'Create task', enabled: true, runsCount: 0, createdBy: 'u1' },
      { id: 'w2', orgId: 'o1', name: 'Rule 2', triggerModule: 'CRM', triggerEvent: 'Created', actionModule: 'Finance', actionDescription: 'Draft invoice', enabled: false, runsCount: 0, createdBy: 'u1' },
    ],
    'crm',
  );
  assert.equal(triggered.length, 1);
  assert.equal(triggered[0].id, 'w1');
});

test('integer minor-unit monetary math prevents floating-point drift and computes profitability', () => {
  assert.equal(toMinorUnits(19.99), 1999);
  assert.equal(addMonetaryAmounts(0.1, 0.2), 0.3);

  const gst = computeTaxBreakdown(1000, 18);
  assert.deepEqual(gst, { subtotal: 1000, tax: 180, total: 1180 });

  const summary = computeProfitabilitySummary([
    { id: 'f1', orgId: 'o1', reference: 'INV-1', kind: 'invoice', counterparty: 'A', amount: 1500.5, currency: 'INR', status: 'paid', dueDate: '2026-12-20', createdBy: 'u1' },
    { id: 'f2', orgId: 'o1', reference: 'INV-2', kind: 'invoice', counterparty: 'B', amount: 800, currency: 'INR', status: 'sent', dueDate: '2026-12-25', createdBy: 'u1' },
    { id: 'f3', orgId: 'o1', reference: 'EXP-1', kind: 'expense', counterparty: 'Vendor', amount: 500.25, currency: 'INR', status: 'paid', dueDate: '2026-12-18', createdBy: 'u1' },
  ]);
  assert.equal(summary.paidRevenue, 1500.5);
  assert.equal(summary.pendingReceivables, 800);
  assert.equal(summary.recordedExpenses, 500.25);
  assert.equal(summary.netProfit, 1000.25);
  assert.equal(summary.paidInvoiceCount, 1);
  assert.equal(summary.unpaidInvoiceCount, 1);

  const ops = computeOperationalMetrics({
    tasks: [
      { id: 't1', orgId: 'o1', project: 'P', title: 'A', assignee: 'U', priority: 'low', status: 'done', dueDate: '', createdBy: 'u1' },
      { id: 't2', orgId: 'o1', project: 'P', title: 'B', assignee: 'U', priority: 'low', status: 'todo', dueDate: '', createdBy: 'u1' },
    ],
    inventory: [
      { id: 'i1', orgId: 'o1', sku: 'S1', name: 'Item', category: 'C', supplier: 'S', stock: 2, reorderLevel: 5, unitPrice: 10, createdBy: 'u1' },
    ],
    appointments: [
      { id: 'a1', orgId: 'o1', clientName: 'C', serviceName: 'Svc', staffName: 'St', scheduledAt: '2026-12-20', durationMins: 30, status: 'scheduled', createdBy: 'u1' },
    ],
    customers: [
      { id: 'c1', orgId: 'o1', name: 'N', email: '', phone: '', company: '', stage: 'active', value: 10, notes: '', createdBy: 'u1' },
    ],
  });
  assert.deepEqual(ops, {
    taskCompletionPct: 50,
    activePipelineCount: 1,
    lowStockCount: 1,
    scheduledAppointmentsCount: 1,
  });
});

test('CSV export neutralizes spreadsheet formula injection prefixes while keeping numeric values intact', () => {
  const csv = buildCsvExport(
    [
      { name: '=HYPERLINK("https://evil.test","Open")', notes: '+SUM(1,2)', company: '-2+3', email: '@SUM(A1)', value: -42.5 },
      { name: '\t=1+1', notes: ' =CMD()', company: 'Normal Corp', email: 'safe@tambeos.app', value: 1200 },
    ],
    ['name', 'notes', 'company', 'email', 'value'],
  );
  const lines = csv.split('\n');
  assert.equal(lines[1], '"\'=HYPERLINK(""https://evil.test"",""Open"")","\'+SUM(1,2)",\'-2+3,\'@SUM(A1),-42.5');
  assert.equal(lines[2], "'\t=1+1,' =CMD(),Normal Corp,safe@tambeos.app,1200");
});

test('module validators enforce length bounds, email syntax, and range limits', () => {
  assert.ok(validateInventoryInput({ sku: '', name: 'Item', category: 'Core', supplier: 'S', stock: 1, reorderLevel: 0, unitPrice: 10 }));
  assert.ok(validateInventoryInput({ sku: 'S1', name: 'Item', category: 'Core', supplier: 'S', stock: -1, reorderLevel: 0, unitPrice: 10 }));
  assert.equal(validateInventoryInput({ sku: 'S1', name: 'Item', category: 'Core', supplier: 'S', stock: 5, reorderLevel: 2, unitPrice: 100 }), null);

  assert.ok(validateAppointmentInput({ clientName: 'C', serviceName: 'S', staffName: 'St', scheduledAt: '2026-12-20', durationMins: 2 }));
  assert.equal(validateAppointmentInput({ clientName: 'C', serviceName: 'S', staffName: 'St', scheduledAt: '2026-12-20', durationMins: 45 }), null);

  assert.ok(validateWorkflowInput({ name: '', triggerEvent: 'Created', actionDescription: 'Notify' }));
  assert.equal(validateWorkflowInput({ name: 'Auto-Invoice', triggerEvent: 'Created', actionDescription: 'Create draft invoice' }), null);

  assert.ok(validateTicketInput({ subject: '', category: 'Operations' }));
  assert.equal(validateTicketInput({ subject: 'Need export review', category: 'Operations' }), null);

  assert.ok(validateMemberInput({ uid: '../bad', email: 'a@b.in', displayName: 'User', department: 'Ops' }));
  assert.ok(validateMemberInput({ email: 'not-an-email', displayName: 'User', department: 'Ops' }));
  assert.equal(validateMemberInput({ uid: 'usr_123', email: 'member@tambeos.in', displayName: 'Riya', department: 'Sales' }), null);
});
