import type {
  AppointmentRecord,
  AuditLog,
  CustomerRecord,
  FinanceRecord,
  IndustryTemplate,
  InventoryRecord,
  Organization,
  OrganizationMember,
  SupportTicket,
  TaskRecord,
  WorkflowRule,
} from '../types/tambeos';
import { formatCurrency } from './businessLogic';

export type ExplorerTargetTab =
  | 'overview'
  | 'crm'
  | 'projects'
  | 'finance'
  | 'inventory'
  | 'appointments'
  | 'workflows'
  | 'team'
  | 'lab'
  | 'billing'
  | 'settings'
  | 'admin';

export type ExplorerSortKey = 'name' | 'modified' | 'type' | 'size';
export type ExplorerSortDir = 'asc' | 'desc';

export interface ExplorerEntry {
  id: string;
  name: string;
  modifiedAt: string;
  modifiedSort: number;
  typeLabel: string;
  sizeLabel: string;
  sizeSort: number;
  kind: 'folder' | 'doc' | 'json';
  targetTab: ExplorerTargetTab;
  summary: string;
}

export interface ExplorerHistoryState {
  stack: ExplorerTargetTab[];
  index: number;
}

export function createInitialHistory(initial: ExplorerTargetTab = 'overview'): ExplorerHistoryState {
  return { stack: [initial], index: 0 };
}

export function pushHistoryTab(
  state: ExplorerHistoryState,
  nextTab: ExplorerTargetTab,
): ExplorerHistoryState {
  const current = state.stack[state.index];
  if (current === nextTab) return state;
  const trimmed = state.stack.slice(0, state.index + 1);
  return {
    stack: [...trimmed, nextTab],
    index: trimmed.length,
  };
}

export function goHistoryBack(state: ExplorerHistoryState): ExplorerHistoryState {
  if (state.index <= 0) return state;
  return { ...state, index: state.index - 1 };
}

export function goHistoryForward(state: ExplorerHistoryState): ExplorerHistoryState {
  if (state.index >= state.stack.length - 1) return state;
  return { ...state, index: state.index + 1 };
}

function parseTimestampMs(raw: unknown, fallbackMs: number): number {
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (raw && typeof raw === 'object' && 'seconds' in raw && typeof (raw as { seconds: unknown }).seconds === 'number') {
    return (raw as { seconds: number }).seconds * 1000;
  }
  return fallbackMs;
}

function formatExplorerDate(ms: number): string {
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hours24 = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${month}/${day}/${year} ${hours12}:${mins} ${ampm}`;
}

export function buildWorkspaceExplorerEntries(params: {
  activeOrg: Organization;
  industry: IndustryTemplate;
  customers: CustomerRecord[];
  tasks: TaskRecord[];
  invoices: FinanceRecord[];
  inventory: InventoryRecord[];
  appointments: AppointmentRecord[];
  workflows: WorkflowRule[];
  tickets: SupportTicket[];
  members: OrganizationMember[];
  auditLogs: AuditLog[];
  revenueTotal: number;
  nowMs?: number;
}): ExplorerEntry[] {
  const baseMs = params.nowMs ?? Date.now();
  const latestMod = (records: { updatedAt?: unknown; createdAt?: unknown }[]) => {
    let best = baseMs;
    for (const r of records) {
      const ts = parseTimestampMs(r.updatedAt ?? r.createdAt, 0);
      if (ts > best) best = ts;
    }
    return best;
  };

  const crmMs = latestMod(params.customers);
  const taskMs = latestMod(params.tasks);
  const finMs = latestMod(params.invoices);
  const invMs = latestMod(params.inventory);
  const apptMs = latestMod(params.appointments);
  const wfMs = latestMod(params.workflows);
  const teamMs = latestMod(params.tickets);
  const auditMs = latestMod(params.auditLogs);

  return [
    {
      id: 'dir-crm',
      name: params.industry.customerTerm,
      modifiedAt: formatExplorerDate(crmMs),
      modifiedSort: crmMs,
      typeLabel: 'Module folder',
      sizeLabel: `${params.customers.length} records`,
      sizeSort: params.customers.length,
      kind: 'folder',
      targetTab: 'crm',
      summary: `${params.customers.length} ${params.industry.customerTerm.toLowerCase()} in ${params.activeOrg.name}`,
    },
    {
      id: 'dir-projects',
      name: params.industry.projectTerm,
      modifiedAt: formatExplorerDate(taskMs),
      modifiedSort: taskMs,
      typeLabel: 'Module folder',
      sizeLabel: `${params.tasks.length} items`,
      sizeSort: params.tasks.length,
      kind: 'folder',
      targetTab: 'projects',
      summary: `${params.tasks.length} tracked deliverables and tasks`,
    },
    {
      id: 'dir-finance',
      name: 'Finance & Bills',
      modifiedAt: formatExplorerDate(finMs),
      modifiedSort: finMs,
      typeLabel: 'Module folder',
      sizeLabel: formatCurrency(params.revenueTotal, params.activeOrg.currency),
      sizeSort: params.revenueTotal,
      kind: 'folder',
      targetTab: 'finance',
      summary: `${params.invoices.length} invoices, quotes, and expenses`,
    },
    {
      id: 'dir-inventory',
      name: 'Inventory',
      modifiedAt: formatExplorerDate(invMs),
      modifiedSort: invMs,
      typeLabel: 'Module folder',
      sizeLabel: `${params.inventory.length} SKUs`,
      sizeSort: params.inventory.length,
      kind: 'folder',
      targetTab: 'inventory',
      summary: `${params.inventory.length} tracked stock items & vendors`,
    },
    {
      id: 'dir-appointments',
      name: params.industry.appointmentTerm,
      modifiedAt: formatExplorerDate(apptMs),
      modifiedSort: apptMs,
      typeLabel: 'Module folder',
      sizeLabel: `${params.appointments.length} slots`,
      sizeSort: params.appointments.length,
      kind: 'folder',
      targetTab: 'appointments',
      summary: `${params.appointments.length} scheduled bookings`,
    },
    {
      id: 'dir-workflows',
      name: 'Workflows',
      modifiedAt: formatExplorerDate(wfMs),
      modifiedSort: wfMs,
      typeLabel: 'Automation folder',
      sizeLabel: `${params.workflows.length} rules`,
      sizeSort: params.workflows.length,
      kind: 'folder',
      targetTab: 'workflows',
      summary: `${params.workflows.filter((w) => w.enabled).length} active cross-module rules`,
    },
    {
      id: 'dir-team',
      name: 'Team & Support',
      modifiedAt: formatExplorerDate(teamMs),
      modifiedSort: teamMs,
      typeLabel: 'RBAC & Tickets',
      sizeLabel: `${params.members.length + params.tickets.length} items`,
      sizeSort: params.members.length + params.tickets.length,
      kind: 'folder',
      targetTab: 'team',
      summary: `${params.members.length} team seats · ${params.tickets.length} support tickets`,
    },
    {
      id: 'dir-lab',
      name: 'Innovation Lab',
      modifiedAt: formatExplorerDate(baseMs),
      modifiedSort: baseMs,
      typeLabel: 'Architecture folder',
      sizeLabel: `${params.activeOrg.activeModules.length} modules`,
      sizeSort: params.activeOrg.activeModules.length,
      kind: 'folder',
      targetTab: 'lab',
      summary: `Blueprint architecture & active module registry`,
    },
    {
      id: 'dir-billing',
      name: 'Plans & Trial',
      modifiedAt: formatExplorerDate(baseMs),
      modifiedSort: baseMs,
      typeLabel: 'Entitlements folder',
      sizeLabel: params.activeOrg.planId.toUpperCase(),
      sizeSort: 1,
      kind: 'folder',
      targetTab: 'billing',
      summary: `Plan entitlements, usage quotas, and trial controls`,
    },
    {
      id: 'dir-settings',
      name: 'Settings & Export',
      modifiedAt: formatExplorerDate(auditMs),
      modifiedSort: auditMs,
      typeLabel: 'System folder',
      sizeLabel: `${params.auditLogs.length} logs`,
      sizeSort: params.auditLogs.length,
      kind: 'folder',
      targetTab: 'settings',
      summary: `Organization configuration, audit logs, and CSV/JSON exports`,
    },
    {
      id: 'doc-org-manifest',
      name: 'organization.json',
      modifiedAt: formatExplorerDate(baseMs),
      modifiedSort: baseMs,
      typeLabel: 'JSON Configuration',
      sizeLabel: `${params.activeOrg.activeModules.length} modules`,
      sizeSort: params.activeOrg.activeModules.length,
      kind: 'json',
      targetTab: 'settings',
      summary: `Tenant ID ${params.activeOrg.id} · ${params.activeOrg.country} (${params.activeOrg.currency})`,
    },
    {
      id: 'doc-readme',
      name: 'README',
      modifiedAt: formatExplorerDate(baseMs),
      modifiedSort: baseMs,
      typeLabel: 'Workspace Guide',
      sizeLabel: '1 KB',
      sizeSort: 1,
      kind: 'doc',
      targetTab: 'lab',
      summary: `${params.industry.name} blueprint — ${params.industry.summary}`,
    },
  ];
}

export function sortExplorerEntries(
  entries: ExplorerEntry[],
  sortKey: ExplorerSortKey,
  sortDir: ExplorerSortDir,
): ExplorerEntry[] {
  const factor = sortDir === 'asc' ? 1 : -1;
  return [...entries].sort((a, b) => {
    // Keep folders grouped ahead of files when sorting by name ascending (OS Explorer standard)
    if (sortKey === 'name' && a.kind === 'folder' && b.kind !== 'folder') return -1;
    if (sortKey === 'name' && a.kind !== 'folder' && b.kind === 'folder') return 1;

    switch (sortKey) {
      case 'name':
        return a.name.localeCompare(b.name) * factor;
      case 'modified':
        return (a.modifiedSort - b.modifiedSort) * factor;
      case 'type':
        return a.typeLabel.localeCompare(b.typeLabel) * factor;
      case 'size':
        return (a.sizeSort - b.sizeSort) * factor;
      default:
        return 0;
    }
  });
}
