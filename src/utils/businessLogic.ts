import { CURRENCY_RATES, getPlanById } from '../data/plans';
import {
  BLUEPRINT_LIMITS,
  type AppointmentRecord,
  type CurrencyCode,
  type CustomerRecord,
  type FinanceRecord,
  type InventoryRecord,
  type Organization,
  type PlanId,
  type SupportTicket,
  type TaskRecord,
  type WorkflowRule,
} from '../types/tambeos';

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const meta = CURRENCY_RATES[currency] ?? CURRENCY_RATES.INR;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${meta.symbol}${amount.toFixed(0)}`;
  }
}

export interface TrialSummary {
  isTrialing: boolean;
  daysRemaining: number;
  isExpired: boolean;
  startLabel: string;
  endLabel: string;
  reminderLevel: 'none' | 'upcoming' | 'urgent' | 'expired';
  policyNotice: string;
}

export function getTrialSummary(org: Pick<Organization, 'subscriptionStatus' | 'trialStartedAt' | 'trialEndsAt'>, now = new Date()): TrialSummary {
  if (org.subscriptionStatus !== 'trialing' || !org.trialEndsAt) {
    return {
      isTrialing: false,
      daysRemaining: 0,
      isExpired: false,
      startLabel: '—',
      endLabel: '—',
      reminderLevel: 'none',
      policyNotice: 'No active trial. Core data remains safely preserved on your selected plan.',
    };
  }
  const endDate = new Date(org.trialEndsAt);
  const startDate = org.trialStartedAt ? new Date(org.trialStartedAt) : now;
  const msDiff = endDate.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(msDiff / (1000 * 60 * 60 * 24)));
  const isExpired = msDiff <= 0;

  let reminderLevel: TrialSummary['reminderLevel'] = 'none';
  if (isExpired) reminderLevel = 'expired';
  else if (daysRemaining <= 3) reminderLevel = 'urgent';
  else if (daysRemaining <= 7) reminderLevel = 'upcoming';

  return {
    isTrialing: !isExpired,
    daysRemaining,
    isExpired,
    startLabel: startDate.toISOString().slice(0, 10),
    endLabel: endDate.toISOString().slice(0, 10),
    reminderLevel,
    policyNotice: isExpired
      ? 'Your 30-day trial ended. No surprise charges were made. Choose a plan or continue on Free with all records preserved.'
      : `30-day trial active until ${endDate.toISOString().slice(0, 10)}. Explicit consent is required before any paid billing begins.`,
  };
}

export function checkPlanEntitlement(
  planId: PlanId,
  metric: 'customers' | 'members' | 'workflows',
  currentCount: number,
  overrides?: Partial<Record<PlanId, { maxCustomers?: number; maxMembers?: number }>>,
): { allowed: boolean; limit: number; reason?: string } {
  const plan = getPlanById(planId);
  const override = overrides?.[planId];
  let limit = plan.maxCustomers;
  if (metric === 'customers') limit = override?.maxCustomers ?? plan.maxCustomers;
  if (metric === 'members') limit = override?.maxMembers ?? plan.maxMembers;
  if (metric === 'workflows') limit = plan.maxWorkflows;

  if (currentCount >= limit) {
    return {
      allowed: false,
      limit,
      reason: `${plan.name} plan allows up to ${limit} ${metric}. Upgrade your workspace plan to add more.`,
    };
  }
  return { allowed: true, limit };
}

export interface SearchHit {
  id: string;
  module: 'CRM' | 'Tasks' | 'Finance' | 'Inventory' | 'Appointments' | 'Tickets';
  title: string;
  subtitle: string;
  status: string;
}

export function universalSearch(
  query: string,
  data: {
    customers: CustomerRecord[];
    tasks: TaskRecord[];
    invoices: FinanceRecord[];
    inventory: InventoryRecord[];
    appointments: AppointmentRecord[];
    tickets: SupportTicket[];
  },
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [];

  for (const c of data.customers) {
    if (`${c.name} ${c.company} ${c.email}`.toLowerCase().includes(q)) {
      hits.push({ id: c.id, module: 'CRM', title: c.name, subtitle: c.company || c.email, status: c.stage });
    }
  }
  for (const t of data.tasks) {
    if (`${t.title} ${t.project} ${t.assignee}`.toLowerCase().includes(q)) {
      hits.push({ id: t.id, module: 'Tasks', title: t.title, subtitle: t.project, status: t.status });
    }
  }
  for (const f of data.invoices) {
    if (`${f.reference} ${f.counterparty} ${f.kind}`.toLowerCase().includes(q)) {
      hits.push({ id: f.id, module: 'Finance', title: `${f.reference} · ${f.counterparty}`, subtitle: `${f.kind} · ${formatCurrency(f.amount, f.currency)}`, status: f.status });
    }
  }
  for (const item of data.inventory) {
    if (`${item.name} ${item.sku} ${item.supplier}`.toLowerCase().includes(q)) {
      hits.push({ id: item.id, module: 'Inventory', title: item.name, subtitle: `${item.sku} · Stock ${item.stock}`, status: item.stock <= item.reorderLevel ? 'reorder' : 'in_stock' });
    }
  }
  for (const a of data.appointments) {
    if (`${a.clientName} ${a.serviceName} ${a.staffName}`.toLowerCase().includes(q)) {
      hits.push({ id: a.id, module: 'Appointments', title: a.clientName, subtitle: `${a.serviceName} · ${a.scheduledAt}`, status: a.status });
    }
  }
  for (const tk of data.tickets) {
    if (`${tk.subject} ${tk.category} ${tk.requesterEmail}`.toLowerCase().includes(q)) {
      hits.push({ id: tk.id, module: 'Tickets', title: tk.subject, subtitle: tk.category, status: tk.status });
    }
  }

  return hits.slice(0, 25);
}

export function buildCsvExport<T extends Record<string, unknown>>(rows: T[], columns: (keyof T)[]): string {
  const escape = (value: unknown): string => {
    const str = value == null ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = columns.map((c) => escape(String(c))).join(',');
  const lines = rows.map((row) => columns.map((col) => escape(row[col])).join(','));
  return [header, ...lines].join('\n');
}

export function buildJsonExportBundle(org: Organization, payload: Record<string, unknown[]>): string {
  return JSON.stringify(
    {
      schemaVersion: 'tambeos-portability-v1',
      exportedAt: new Date().toISOString(),
      organization: {
        id: org.id,
        name: org.name,
        workspaceType: org.workspaceType,
        industryId: org.industryId,
        country: org.country,
        currency: org.currency,
        timezone: org.timezone,
        planId: org.planId,
      },
      data: payload,
    },
    null,
    2,
  );
}

export function validateCustomerInput(input: { name: string; email: string; phone: string; company: string; value: number; notes: string }): string | null {
  if (!input.name.trim() || input.name.trim().length > BLUEPRINT_LIMITS.maxNameLength) {
    return `Customer name must be between 1 and ${BLUEPRINT_LIMITS.maxNameLength} characters.`;
  }
  if (input.email.trim() && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) || input.email.length > BLUEPRINT_LIMITS.maxEmailLength)) {
    return 'Please enter a valid email address.';
  }
  if (input.phone.length > BLUEPRINT_LIMITS.maxPhoneLength) {
    return `Phone must be at most ${BLUEPRINT_LIMITS.maxPhoneLength} characters.`;
  }
  if (input.notes.length > BLUEPRINT_LIMITS.maxNotesLength) {
    return `Notes must be at most ${BLUEPRINT_LIMITS.maxNotesLength} characters.`;
  }
  if (Number.isNaN(input.value) || input.value < 0) {
    return 'Estimated value must be zero or positive.';
  }
  return null;
}

export function validateTaskInput(input: { project: string; title: string }): string | null {
  if (!input.project.trim() || input.project.trim().length > BLUEPRINT_LIMITS.maxNameLength) {
    return `Project name must be between 1 and ${BLUEPRINT_LIMITS.maxNameLength} characters.`;
  }
  if (!input.title.trim() || input.title.trim().length > BLUEPRINT_LIMITS.maxTitleLength) {
    return `Task title must be between 1 and ${BLUEPRINT_LIMITS.maxTitleLength} characters.`;
  }
  return null;
}

export function validateFinanceInput(input: { reference: string; counterparty: string; amount: number }): string | null {
  if (!input.reference.trim() || input.reference.trim().length > 64) {
    return 'Reference number is required (max 64 characters).';
  }
  if (!input.counterparty.trim() || input.counterparty.trim().length > BLUEPRINT_LIMITS.maxNameLength) {
    return 'Counterparty name is required (max 120 characters).';
  }
  if (Number.isNaN(input.amount) || input.amount < 0) {
    return 'Amount must be zero or greater.';
  }
  return null;
}

export function evaluateTriggeredWorkflows(
  rules: WorkflowRule[],
  triggerModule: string,
): WorkflowRule[] {
  return rules.filter((r) => r.enabled && r.triggerModule.toLowerCase() === triggerModule.toLowerCase());
}

/**
 * Integer minor-unit (paise/cents) monetary arithmetic (Part 22.3).
 * Avoids IEEE-754 floating-point drift on sums and tax calculations.
 */
export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromMinorUnits(minor: number): number {
  if (!Number.isFinite(minor)) return 0;
  return Math.round(minor) / 100;
}

export function addMonetaryAmounts(...amounts: number[]): number {
  const totalMinor = amounts.reduce((sum, val) => sum + toMinorUnits(val), 0);
  return fromMinorUnits(totalMinor);
}

export function computeTaxBreakdown(
  subtotal: number,
  taxRatePct: number,
): { subtotal: number; tax: number; total: number } {
  const subMinor = toMinorUnits(Math.max(0, subtotal));
  const rate = Math.max(0, taxRatePct);
  const taxMinor = Math.round((subMinor * rate) / 100);
  return {
    subtotal: fromMinorUnits(subMinor),
    tax: fromMinorUnits(taxMinor),
    total: fromMinorUnits(subMinor + taxMinor),
  };
}

export interface ProfitabilitySummary {
  paidRevenue: number;
  pendingReceivables: number;
  recordedExpenses: number;
  netProfit: number;
  paidInvoiceCount: number;
  unpaidInvoiceCount: number;
}

export function computeProfitabilitySummary(records: FinanceRecord[]): ProfitabilitySummary {
  let paidMinor = 0;
  let pendingMinor = 0;
  let expenseMinor = 0;
  let paidInvoiceCount = 0;
  let unpaidInvoiceCount = 0;

  for (const r of records) {
    const minor = toMinorUnits(r.amount);
    if (r.kind === 'invoice') {
      if (r.status === 'paid') {
        paidMinor += minor;
        paidInvoiceCount += 1;
      } else {
        pendingMinor += minor;
        unpaidInvoiceCount += 1;
      }
    } else if (r.kind === 'expense') {
      expenseMinor += minor;
    }
  }

  return {
    paidRevenue: fromMinorUnits(paidMinor),
    pendingReceivables: fromMinorUnits(pendingMinor),
    recordedExpenses: fromMinorUnits(expenseMinor),
    netProfit: fromMinorUnits(paidMinor - expenseMinor),
    paidInvoiceCount,
    unpaidInvoiceCount,
  };
}

export interface OperationalMetrics {
  taskCompletionPct: number;
  activePipelineCount: number;
  lowStockCount: number;
  scheduledAppointmentsCount: number;
}

export function computeOperationalMetrics(data: {
  tasks: TaskRecord[];
  inventory: InventoryRecord[];
  appointments: AppointmentRecord[];
  customers: CustomerRecord[];
}): OperationalMetrics {
  const doneCount = data.tasks.filter((t) => t.status === 'done').length;
  const taskCompletionPct = data.tasks.length === 0 ? 0 : Math.round((doneCount / data.tasks.length) * 100);
  const activePipelineCount = data.customers.filter((c) => c.stage === 'qualified' || c.stage === 'active').length;
  const lowStockCount = data.inventory.filter((i) => i.stock <= i.reorderLevel).length;
  const scheduledAppointmentsCount = data.appointments.filter((a) => a.status === 'scheduled').length;

  return {
    taskCompletionPct,
    activePipelineCount,
    lowStockCount,
    scheduledAppointmentsCount,
  };
}

