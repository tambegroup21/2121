import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Command,
  CreditCard,
  Download,
  FlaskConical,
  Folder,
  HardDrive,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sun,
  Trash2,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { INDUSTRY_ECOSYSTEM, getIndustryById } from '../data/industries';
import { BUSINESS_MODULES, SEED_PREVIEW_DATA } from '../data/modulesCatalog';
import { SUBSCRIPTION_PLANS, computePlanPrice } from '../data/plans';
import { getReadableFirestoreError, isSuperAdminUser, signOutUser } from '../lib/firebase';
import {
  addOrgMember,
  addOrgRecord,
  createWorkspaceFromOnboarding,
  deleteOrgRecord,
  fetchSuperAdminSummary,
  savePublicPlatformConfig,
  updateOrgMemberRole,
  updateOrgRecord,
  updateOrganizationSettings,
} from '../lib/firestoreService';
import type {
  AppointmentRecord,
  AuditLog,
  BillingCycle,
  CurrencyCode,
  CustomerRecord,
  FinanceRecord,
  InventoryRecord,
  Organization,
  OrganizationMember,
  PlanId,
  PlatformPublicConfig,
  SupportTicket,
  TaskRecord,
  UserProfile,
  WorkflowRule,
} from '../types/tambeos';
import {
  buildCsvExport,
  buildJsonExportBundle,
  checkPlanEntitlement,
  computeOperationalMetrics,
  computeProfitabilitySummary,
  formatCurrency,
  getTrialSummary,
  universalSearch,
  validateAppointmentInput,
  validateCustomerInput,
  validateFinanceInput,
  validateInventoryInput,
  validateMemberInput,
  validateTaskInput,
  validateTicketInput,
  validateWorkflowInput,
} from '../utils/businessLogic';
import { getEffectiveOrgRole, hasPermission, type OrgRole } from '../utils/permissions';
import { ExplorerDirectory, type ExplorerViewMode } from './ExplorerDirectory';
import {
  buildWorkspaceExplorerEntries,
  createInitialHistory,
  goHistoryBack,
  goHistoryForward,
  pushHistoryTab,
} from '../utils/explorer';

export type WorkspaceTab =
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

interface WorkspaceShellProps {
  firebaseUser: User | null;
  isPreviewMode: boolean;
  organizations: Organization[];
  activeOrg: Organization;
  onSelectOrg: (org: Organization) => void;
  onOrgUpdated: (org: Organization) => void;
  onOrgCreated: (org: Organization) => void;
  initialData: {
    members: OrganizationMember[];
    customers: CustomerRecord[];
    tasks: TaskRecord[];
    invoices: FinanceRecord[];
    inventory: InventoryRecord[];
    appointments: AppointmentRecord[];
    workflows: WorkflowRule[];
    tickets: SupportTicket[];
    auditLogs: AuditLog[];
  };
  platformConfig: PlatformPublicConfig | null;
  onPlatformConfigSaved: (cfg: PlatformPublicConfig) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExitToAuth: () => void;
  onExitToLanding: () => void;
}

export function WorkspaceShell({
  firebaseUser,
  isPreviewMode,
  organizations,
  activeOrg,
  onSelectOrg,
  onOrgUpdated,
  onOrgCreated,
  initialData,
  platformConfig,
  onPlatformConfigSaved,
  darkMode,
  onToggleDarkMode,
  onExitToAuth,
  onExitToLanding,
}: WorkspaceShellProps) {
  const [navHistory, setNavHistory] = useState(() => createInitialHistory('overview'));
  const tab = navHistory.stack[navHistory.index] as WorkspaceTab;
  const canGoBack = navHistory.index > 0;
  const canGoForward = navHistory.index < navHistory.stack.length - 1;
  const canGoUp = tab !== 'overview';
  const [explorerViewMode, setExplorerViewMode] = useState<ExplorerViewMode>('details');
  const [quickAccessExpanded, setQuickAccessExpanded] = useState(true);
  const [workspaceTreeExpanded, setWorkspaceTreeExpanded] = useState(true);
  const [drivesExpanded, setDrivesExpanded] = useState(true);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (!inEditable && e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        setNavHistory((prev) => goHistoryBack(prev));
      } else if (!inEditable && e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        setNavHistory((prev) => goHistoryForward(prev));
      } else if (!inEditable && e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        setNavHistory((prev) => pushHistoryTab(prev, 'overview'));
      } else if (e.key === 'Escape') {
        if (paletteOpen) {
          setPaletteOpen(false);
        } else if (sidebarOpen) {
          setSidebarOpen(false);
        } else if (searchQuery) {
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, sidebarOpen, searchQuery]);

  // Local reactive copies backed by Firestore writes when authenticated
  const [members, setMembers] = useState<OrganizationMember[]>(initialData.members);
  const [customers, setCustomers] = useState<CustomerRecord[]>(initialData.customers);
  const [tasks, setTasks] = useState<TaskRecord[]>(initialData.tasks);
  const [invoices, setInvoices] = useState<FinanceRecord[]>(initialData.invoices);
  const [inventory, setInventory] = useState<InventoryRecord[]>(initialData.inventory);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>(initialData.appointments);
  const [workflows, setWorkflows] = useState<WorkflowRule[]>(initialData.workflows);
  const [tickets, setTickets] = useState<SupportTicket[]>(initialData.tickets);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialData.auditLogs);

  // Forms
  const [custForm, setCustForm] = useState({ name: '', email: '', phone: '', company: '', value: '15000', notes: '' });
  const [taskForm, setTaskForm] = useState({ project: '', title: '', assignee: '', priority: 'medium' as 'low' | 'medium' | 'high', dueDate: '2026-12-28' });
  const [finForm, setFinForm] = useState({ reference: '', kind: 'invoice' as 'invoice' | 'quotation' | 'expense', counterparty: '', amount: '', dueDate: '2026-12-30' });
  const [invForm, setInvForm] = useState({ sku: '', name: '', category: 'Core', supplier: '', stock: '20', reorderLevel: '5', unitPrice: '500' });
  const [apptForm, setApptForm] = useState({ clientName: '', serviceName: '', staffName: '', scheduledAt: '2026-12-20 11:00', durationMins: '45' });
  const [wfForm, setWfForm] = useState({ name: '', triggerModule: 'CRM', triggerEvent: 'Customer added', actionModule: 'Tasks', actionDescription: 'Create welcome checklist task' });
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'Operations', priority: 'medium' as 'low' | 'medium' | 'high' });
  const [memberForm, setMemberForm] = useState({ uid: '', email: '', displayName: '', orgRole: 'staff' as 'manager' | 'staff' | 'viewer', department: 'Operations' });
  const [bizUpgradeName, setBizUpgradeName] = useState('');
  const [bizUpgradeIndustry, setBizUpgradeIndustry] = useState('digital-agency');

  // Billing explicit consent dialog state
  const [pendingUpgradePlan, setPendingUpgradePlan] = useState<PlanId | null>(null);
  const [billingConsentChecked, setBillingConsentChecked] = useState(false);

  // Super Admin state
  const isAdmin = isSuperAdminUser(firebaseUser);
  const [adminLoaded, setAdminLoaded] = useState(false);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminOrgs, setAdminOrgs] = useState<Organization[]>([]);
  const [adminAnnouncement, setAdminAnnouncement] = useState(platformConfig?.announcement ?? '');
  const [adminStarterPrice, setAdminStarterPrice] = useState(String(platformConfig?.planOverrides?.starter?.monthlyInr ?? 249));

  const industry = getIndustryById(activeOrg.industryId);
  const trial = useMemo(() => getTrialSummary(activeOrg), [activeOrg]);
  const effectiveRole = useMemo(
    () =>
      getEffectiveOrgRole({
        uid: firebaseUser?.uid,
        ownerId: activeOrg.ownerId,
        members,
        isPreviewMode,
      }),
    [firebaseUser?.uid, activeOrg.ownerId, members, isPreviewMode],
  );
  const canManageTeam = hasPermission(effectiveRole, 'team', 'manage');
  const canWriteCustomers = hasPermission(effectiveRole, 'customers', 'create');
  const actor = {
    uid: firebaseUser?.uid ?? 'preview_user',
    email: firebaseUser?.email ?? 'preview@tambeos.local',
  };

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const deferredPaletteQuery = useDeferredValue(paletteQuery);

  const searchResults = useMemo(
    () => universalSearch(deferredSearchQuery, { customers, tasks, invoices, inventory, appointments, tickets }),
    [deferredSearchQuery, customers, tasks, invoices, inventory, appointments, tickets],
  );
  const paletteRecordHits = useMemo(
    () => universalSearch(deferredPaletteQuery, { customers, tasks, invoices, inventory, appointments, tickets }),
    [deferredPaletteQuery, customers, tasks, invoices, inventory, appointments, tickets],
  );

  const profitability = useMemo(() => computeProfitabilitySummary(invoices), [invoices]);
  const opsMetrics = useMemo(
    () => computeOperationalMetrics({ tasks, inventory, appointments, customers }),
    [tasks, inventory, appointments, customers],
  );
  const revenueTotal = profitability.paidRevenue;
  const openTasksCount = useMemo(() => tasks.filter((t) => t.status !== 'done').length, [tasks]);
  const lowStockCount = opsMetrics.lowStockCount;

  const notify = (msg: string) => {
    setErrorBanner(null);
    setStatusBanner(msg);
  };

  const fail = (msg: string) => {
    setStatusBanner(null);
    setErrorBanner(getReadableFirestoreError(msg, msg));
  };

  const pushLocalAudit = (action: string, module: string, summary: string) => {
    setAuditLogs((prev) => [
      {
        id: `log_${Date.now()}`,
        orgId: activeOrg.id,
        actorUid: actor.uid,
        actorEmail: actor.email,
        action,
        module,
        summary,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  // --- CRUD Handlers ---
  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const entitlement = checkPlanEntitlement(activeOrg.planId, 'customers', customers.length, platformConfig?.planOverrides);
    if (!entitlement.allowed) {
      fail(entitlement.reason ?? 'Customer limit reached.');
      return;
    }
    const val = Number(custForm.value || 0);
    const err = validateCustomerInput({
      name: custForm.name,
      email: custForm.email,
      phone: custForm.phone,
      company: custForm.company,
      value: val,
      notes: custForm.notes,
    });
    if (err) {
      fail(err);
      return;
    }

    const payload = {
      name: custForm.name.trim(),
      email: custForm.email.trim(),
      phone: custForm.phone.trim(),
      company: custForm.company.trim(),
      stage: 'lead' as const,
      value: val,
      notes: custForm.notes.trim(),
      createdBy: actor.uid,
    };

    setBusyAction('customer');
    try {
      if (isPreviewMode) {
        const rec: CustomerRecord = { ...payload, id: `cust_${Date.now()}`, orgId: activeOrg.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        setCustomers((prev) => [rec, ...prev]);
        pushLocalAudit('customer.created', 'CRM', `Added ${rec.name}`);
      } else {
        const rec = await addOrgRecord<CustomerRecord>(
          activeOrg.id,
          'customers',
          'cust',
          payload,
          actor,
          'customer.created',
          `Added ${payload.name}`,
        );
        setCustomers((prev) => [rec, ...prev]);
      }
      setCustForm({ name: '', email: '', phone: '', company: '', value: '15000', notes: '' });
      notify(`${industry.customerTerm.slice(0, -1) || 'Record'} "${payload.name}" saved.`);
    } catch (e2) {
      fail(e2 instanceof Error ? e2.message : 'Failed to save record.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdvanceCustomer = async (rec: CustomerRecord) => {
    const order: CustomerRecord['stage'][] = ['lead', 'qualified', 'active', 'retained'];
    const nextStage = order[(order.indexOf(rec.stage) + 1) % order.length];
    try {
      if (!isPreviewMode) {
        await updateOrgRecord(activeOrg.id, 'customers', rec.id, { stage: nextStage });
      }
      setCustomers((prev) => prev.map((c) => (c.id === rec.id ? { ...c, stage: nextStage } : c)));
      notify(`Updated ${rec.name} stage to ${nextStage}.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not update stage.');
    }
  };

  const handleDeleteRecord = async (
    sub: 'customers' | 'tasks' | 'invoices' | 'inventory' | 'appointments' | 'workflows' | 'tickets',
    id: string,
    label: string,
  ) => {
    try {
      if (!isPreviewMode) {
        await deleteOrgRecord(activeOrg.id, sub, id);
      }
      if (sub === 'customers') setCustomers((p) => p.filter((x) => x.id !== id));
      if (sub === 'tasks') setTasks((p) => p.filter((x) => x.id !== id));
      if (sub === 'invoices') setInvoices((p) => p.filter((x) => x.id !== id));
      if (sub === 'inventory') setInventory((p) => p.filter((x) => x.id !== id));
      if (sub === 'appointments') setAppointments((p) => p.filter((x) => x.id !== id));
      if (sub === 'workflows') setWorkflows((p) => p.filter((x) => x.id !== id));
      if (sub === 'tickets') setTickets((p) => p.filter((x) => x.id !== id));
      notify(`Removed "${label}".`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Delete blocked.');
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const err = validateTaskInput({ project: taskForm.project, title: taskForm.title });
    if (err) {
      fail(err);
      return;
    }
    const payload = {
      project: taskForm.project.trim(),
      title: taskForm.title.trim(),
      assignee: taskForm.assignee.trim() || actor.email,
      priority: taskForm.priority,
      status: 'todo' as const,
      dueDate: taskForm.dueDate,
      createdBy: actor.uid,
    };
    setBusyAction('task');
    try {
      if (isPreviewMode) {
        const rec: TaskRecord = { ...payload, id: `task_${Date.now()}`, orgId: activeOrg.id };
        setTasks((p) => [rec, ...p]);
        pushLocalAudit('task.created', 'Projects', `Created task ${rec.title}`);
      } else {
        const rec = await addOrgRecord<TaskRecord>(activeOrg.id, 'tasks', 'task', payload, actor, 'task.created', `Created task ${payload.title}`);
        setTasks((p) => [rec, ...p]);
      }
      setTaskForm({ project: '', title: '', assignee: '', priority: 'medium', dueDate: '2026-12-28' });
      notify(`Task "${payload.title}" added.`);
    } catch (e2) {
      fail(e2 instanceof Error ? e2.message : 'Failed to create task.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCycleTaskStatus = async (task: TaskRecord) => {
    const order: TaskRecord['status'][] = ['todo', 'in_progress', 'review', 'done'];
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    try {
      if (!isPreviewMode) {
        await updateOrgRecord(activeOrg.id, 'tasks', task.id, { status: next });
      }
      setTasks((p) => p.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not update task.');
    }
  };

  const handleAddFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const amt = Number(finForm.amount || 0);
    const err = validateFinanceInput({ reference: finForm.reference, counterparty: finForm.counterparty, amount: amt });
    if (err) {
      fail(err);
      return;
    }
    const payload = {
      reference: finForm.reference.trim(),
      kind: finForm.kind,
      counterparty: finForm.counterparty.trim(),
      amount: amt,
      currency: activeOrg.currency,
      status: 'sent' as const,
      dueDate: finForm.dueDate,
      createdBy: actor.uid,
    };
    setBusyAction('finance');
    try {
      if (isPreviewMode) {
        const rec: FinanceRecord = { ...payload, id: `fin_${Date.now()}`, orgId: activeOrg.id };
        setInvoices((p) => [rec, ...p]);
        pushLocalAudit('finance.created', 'Finance', `Issued ${rec.reference}`);
      } else {
        const rec = await addOrgRecord<FinanceRecord>(activeOrg.id, 'invoices', 'fin', payload, actor, 'finance.created', `Issued ${payload.reference}`);
        setInvoices((p) => [rec, ...p]);
      }
      setFinForm({ reference: '', kind: 'invoice', counterparty: '', amount: '', dueDate: '2026-12-30' });
      notify(`${payload.kind} ${payload.reference} recorded.`);
    } catch (e2) {
      fail(e2 instanceof Error ? e2.message : 'Failed to save finance record.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkInvoicePaid = async (inv: FinanceRecord) => {
    if (inv.status === 'paid') return;
    try {
      if (!isPreviewMode) {
        await updateOrgRecord(activeOrg.id, 'invoices', inv.id, { status: 'paid' });
      }
      setInvoices((p) => p.map((i) => (i.id === inv.id ? { ...i, status: 'paid' } : i)));
      notify(`${inv.reference} marked paid and locked against tampering.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not mark paid.');
    }
  };

  const handleAddInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const stock = Number(invForm.stock || 0);
    const reorderLevel = Number(invForm.reorderLevel || 0);
    const unitPrice = Number(invForm.unitPrice || 0);
    const err = validateInventoryInput({
      sku: invForm.sku,
      name: invForm.name,
      category: invForm.category.trim() || 'General',
      supplier: invForm.supplier.trim() || 'Primary Supplier',
      stock,
      reorderLevel,
      unitPrice,
    });
    if (err) {
      fail(err);
      return;
    }
    const payload = {
      sku: invForm.sku.trim(),
      name: invForm.name.trim(),
      category: invForm.category.trim() || 'General',
      supplier: invForm.supplier.trim() || 'Primary Supplier',
      stock,
      reorderLevel,
      unitPrice,
      createdBy: actor.uid,
    };
    setBusyAction('inventory');
    try {
      if (isPreviewMode) {
        const rec: InventoryRecord = { ...payload, id: `item_${Date.now()}`, orgId: activeOrg.id };
        setInventory((p) => [rec, ...p]);
      } else {
        const rec = await addOrgRecord<InventoryRecord>(activeOrg.id, 'inventory', 'item', payload, actor, 'inventory.created', `Added SKU ${payload.sku}`);
        setInventory((p) => [rec, ...p]);
      }
      setInvForm({ sku: '', name: '', category: 'Core', supplier: '', stock: '20', reorderLevel: '5', unitPrice: '500' });
      notify(`SKU ${payload.sku} added.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to add inventory item.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdjustStock = async (item: InventoryRecord, delta: number) => {
    const nextStock = Math.max(0, item.stock + delta);
    try {
      if (!isPreviewMode) {
        await updateOrgRecord(activeOrg.id, 'inventory', item.id, { stock: nextStock });
      }
      setInventory((p) => p.map((i) => (i.id === item.id ? { ...i, stock: nextStock } : i)));
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not update stock.');
    }
  };

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const durationMins = Number(apptForm.durationMins || 30);
    const err = validateAppointmentInput({
      clientName: apptForm.clientName,
      serviceName: apptForm.serviceName,
      staffName: apptForm.staffName.trim() || 'Assigned Lead',
      scheduledAt: apptForm.scheduledAt,
      durationMins,
    });
    if (err) {
      fail(err);
      return;
    }
    const payload = {
      clientName: apptForm.clientName.trim(),
      serviceName: apptForm.serviceName.trim(),
      staffName: apptForm.staffName.trim() || 'Assigned Lead',
      scheduledAt: apptForm.scheduledAt.trim(),
      durationMins,
      status: 'scheduled' as const,
      createdBy: actor.uid,
    };
    setBusyAction('appointment');
    try {
      if (isPreviewMode) {
        const rec: AppointmentRecord = { ...payload, id: `appt_${Date.now()}`, orgId: activeOrg.id };
        setAppointments((p) => [rec, ...p]);
      } else {
        const rec = await addOrgRecord<AppointmentRecord>(activeOrg.id, 'appointments', 'appt', payload, actor, 'appointment.created', `Booked ${payload.clientName}`);
        setAppointments((p) => [rec, ...p]);
      }
      setApptForm({ clientName: '', serviceName: '', staffName: '', scheduledAt: '2026-12-20 11:00', durationMins: '45' });
      notify(`${industry.appointmentTerm.slice(0, -1) || 'Booking'} scheduled.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to schedule.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCompleteAppointment = async (appt: AppointmentRecord) => {
    try {
      if (!isPreviewMode) {
        await updateOrgRecord(activeOrg.id, 'appointments', appt.id, { status: 'completed' });
      }
      setAppointments((p) => p.map((a) => (a.id === appt.id ? { ...a, status: 'completed' } : a)));
      notify(`Marked ${appt.clientName}'s session completed.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to update booking.');
    }
  };

  const handleAddWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const entitlement = checkPlanEntitlement(activeOrg.planId, 'workflows', workflows.length);
    if (!entitlement.allowed) {
      fail(entitlement.reason ?? 'Workflow limit reached.');
      return;
    }
    const err = validateWorkflowInput({
      name: wfForm.name,
      triggerEvent: wfForm.triggerEvent,
      actionDescription: wfForm.actionDescription,
    });
    if (err) {
      fail(err);
      return;
    }
    const payload = {
      name: wfForm.name.trim(),
      triggerModule: wfForm.triggerModule,
      triggerEvent: wfForm.triggerEvent.trim(),
      actionModule: wfForm.actionModule,
      actionDescription: wfForm.actionDescription.trim(),
      enabled: true,
      runsCount: 0,
      createdBy: actor.uid,
    };
    setBusyAction('workflow');
    try {
      if (isPreviewMode) {
        const rec: WorkflowRule = { ...payload, id: `wf_${Date.now()}`, orgId: activeOrg.id };
        setWorkflows((p) => [rec, ...p]);
      } else {
        const rec = await addOrgRecord<WorkflowRule>(activeOrg.id, 'workflows', 'wf', payload, actor, 'workflow.created', `Created rule ${payload.name}`);
        setWorkflows((p) => [rec, ...p]);
      }
      setWfForm({ name: '', triggerModule: 'CRM', triggerEvent: 'Customer added', actionModule: 'Tasks', actionDescription: 'Create welcome checklist task' });
      notify(`Workflow "${payload.name}" active.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to create workflow.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunWorkflowTest = async (wf: WorkflowRule) => {
    const nextRuns = wf.runsCount + 1;
    try {
      if (!isPreviewMode) {
        await updateOrgRecord(activeOrg.id, 'workflows', wf.id, { runsCount: nextRuns });
      }
      setWorkflows((p) => p.map((w) => (w.id === wf.id ? { ...w, runsCount: nextRuns } : w)));
      pushLocalAudit('workflow.executed', 'Workflows', `Triggered "${wf.name}" (${wf.triggerModule} -> ${wf.actionModule})`);
      notify(`Executed "${wf.name}" (${nextRuns} total runs).`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not run workflow.');
    }
  };

  const handleAddTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const err = validateTicketInput({
      subject: ticketForm.subject,
      category: ticketForm.category,
    });
    if (err) {
      fail(err);
      return;
    }
    const payload = {
      subject: ticketForm.subject.trim(),
      category: ticketForm.category,
      priority: ticketForm.priority,
      status: 'open' as const,
      requesterEmail: actor.email,
      createdBy: actor.uid,
    };
    setBusyAction('ticket');
    try {
      if (isPreviewMode) {
        const rec: SupportTicket = { ...payload, id: `tkt_${Date.now()}`, orgId: activeOrg.id };
        setTickets((p) => [rec, ...p]);
      } else {
        const rec = await addOrgRecord<SupportTicket>(activeOrg.id, 'tickets', 'tkt', payload, actor, 'ticket.opened', `Ticket: ${payload.subject}`);
        setTickets((p) => [rec, ...p]);
      }
      setTicketForm({ subject: '', category: 'Operations', priority: 'medium' });
      notify('Support ticket logged.');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    const entitlement = checkPlanEntitlement(activeOrg.planId, 'members', members.length, platformConfig?.planOverrides);
    if (!entitlement.allowed) {
      fail(entitlement.reason ?? 'Seat limit reached.');
      return;
    }
    const err = validateMemberInput({
      uid: memberForm.uid,
      email: memberForm.email,
      displayName: memberForm.displayName,
      department: memberForm.department.trim() || 'Operations',
    });
    if (err) {
      fail(err);
      return;
    }
    const memberUid = memberForm.uid.trim() || `inv_${Date.now().toString(36)}`;
    const rec: OrganizationMember = {
      uid: memberUid,
      email: memberForm.email.trim(),
      displayName: memberForm.displayName.trim(),
      orgRole: memberForm.orgRole,
      department: memberForm.department.trim() || 'Operations',
      status: 'invited',
    };
    setBusyAction('member');
    try {
      if (!isPreviewMode) {
        await addOrgMember(activeOrg.id, rec);
      }
      setMembers((p) => [...p, rec]);
      setMemberForm({ uid: '', email: '', displayName: '', orgRole: 'staff', department: 'Operations' });
      notify(`Added ${rec.displayName} (${rec.orgRole}).`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to add member.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleOrgModule = async (modId: string) => {
    const next = activeOrg.activeModules.includes(modId)
      ? activeOrg.activeModules.filter((m) => m !== modId)
      : [...activeOrg.activeModules, modId];
    if (next.length === 0) {
      fail('At least one module must remain active.');
      return;
    }
    try {
      if (!isPreviewMode) {
        await updateOrganizationSettings(activeOrg.id, { activeModules: next }, actor, `Updated active modules (${next.length})`);
      }
      onOrgUpdated({ ...activeOrg, activeModules: next });
      notify('Workspace module configuration updated.');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to update modules.');
    }
  };

  const handleSwitchIndustry = async (nextIndustryId: string) => {
    const template = getIndustryById(nextIndustryId);
    try {
      if (!isPreviewMode) {
        await updateOrganizationSettings(
          activeOrg.id,
          { industryId: template.id, activeModules: template.defaultModules },
          actor,
          `Switched industry blueprint to ${template.name}`,
        );
      }
      onOrgUpdated({ ...activeOrg, industryId: template.id, activeModules: template.defaultModules });
      notify(`Switched workspace blueprint to ${template.name}.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not switch industry.');
    }
  };

  const handlePersonalToBusinessTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    if (!bizUpgradeName.trim()) {
      fail('Enter a business name to create your separate business organization.');
      return;
    }
    if (isPreviewMode || !firebaseUser) {
      fail('Sign in with Google to persist a new business organization alongside your personal workspace.');
      return;
    }
    setBusyAction('bizUpgrade');
    try {
      const template = getIndustryById(bizUpgradeIndustry);
      const newOrg = await createWorkspaceFromOnboarding({
        user: firebaseUser,
        displayName: firebaseUser.displayName ?? 'Owner',
        country: activeOrg.country,
        currency: activeOrg.currency,
        timezone: activeOrg.timezone,
        workspaceType: 'business',
        businessName: bizUpgradeName.trim(),
        industryId: template.id,
        businessSize: 'small',
        selectedModules: template.defaultModules,
        planId: 'starter',
        startTrial: true,
      });
      setBizUpgradeName('');
      onOrgCreated(newOrg);
      notify(`Created business organization "${newOrg.name}". Your personal workspace remains untouched.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not create business workspace.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadJsonExport = () => {
    const json = buildJsonExportBundle(activeOrg, {
      members,
      customers,
      tasks,
      invoices,
      inventory,
      appointments,
      workflows,
      tickets,
      auditLogs,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tambeos-${activeOrg.id}-portability.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded complete JSON portability bundle.');
  };

  const handleDownloadCustomersCsv = () => {
    const csv = buildCsvExport(customers as unknown as Record<string, unknown>[], ['id', 'name', 'email', 'phone', 'company', 'stage', 'value']);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tambeos-${activeOrg.id}-customers.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded customers CSV.');
  };

  const handleConfirmPlanChange = async () => {
    if (!pendingUpgradePlan || busyAction) return;
    if (pendingUpgradePlan !== 'free' && !billingConsentChecked) {
      fail('Please confirm explicit billing authorization first.');
      return;
    }
    const nextStatus = pendingUpgradePlan === 'free' ? 'free' : 'trialing';
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    setBusyAction('billing');
    try {
      if (!isPreviewMode) {
        await updateOrganizationSettings(
          activeOrg.id,
          {
            planId: pendingUpgradePlan,
            subscriptionStatus: nextStatus,
            trialStartedAt: pendingUpgradePlan === 'free' ? '' : now.toISOString(),
            trialEndsAt: pendingUpgradePlan === 'free' ? '' : end.toISOString(),
            trialConsentAccepted: pendingUpgradePlan !== 'free' && billingConsentChecked,
          },
          actor,
          `Changed subscription plan to ${pendingUpgradePlan}`,
        );
      }
      onOrgUpdated({
        ...activeOrg,
        planId: pendingUpgradePlan,
        subscriptionStatus: nextStatus,
        trialStartedAt: pendingUpgradePlan === 'free' ? '' : now.toISOString(),
        trialEndsAt: pendingUpgradePlan === 'free' ? '' : end.toISOString(),
        trialConsentAccepted: pendingUpgradePlan !== 'free' && billingConsentChecked,
      });
      setPendingUpgradePlan(null);
      setBillingConsentChecked(false);
      notify(`Workspace plan updated to ${pendingUpgradePlan}. Paid checkout requires verified payment provider confirmation.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to update plan.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadAdminConsole = async () => {
    if (!isAdmin) return;
    try {
      const summary = await fetchSuperAdminSummary();
      setAdminUsers(summary.users);
      setAdminOrgs(summary.organizations);
      setAdminLoaded(true);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not fetch Super Admin telemetry.');
    }
  };

  const handleSaveAdminConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !firebaseUser) return;
    const starterInr = Math.max(0, Number(adminStarterPrice || 249));
    const nextCfg: Omit<PlatformPublicConfig, 'updatedAt'> = {
      announcement: adminAnnouncement.trim(),
      featureFlags: ['innovation-lab-v1', 'portability-export-v1', 'india-gst-ready'],
      planOverrides: {
        ...(platformConfig?.planOverrides ?? {}),
        starter: { monthlyInr: starterInr },
      },
      updatedBy: firebaseUser.uid,
    };
    try {
      await savePublicPlatformConfig(nextCfg);
      onPlatformConfigSaved({ ...nextCfg, updatedAt: new Date().toISOString() });
      notify('Published Super Admin pricing & announcement configuration.');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Failed to save Super Admin config.');
    }
  };

  const handleChangeMemberRole = async (member: OrganizationMember, nextRole: OrgRole) => {
    if (member.orgRole === nextRole || member.orgRole === 'owner') return;
    if (!canManageTeam) {
      fail('Only workspace owners can modify team role assignments.');
      return;
    }
    try {
      if (!isPreviewMode) {
        await updateOrgMemberRole(activeOrg.id, member.uid, member.orgRole, nextRole, actor, member.email);
      }
      setMembers((prev) => prev.map((m) => (m.uid === member.uid ? { ...m, orgRole: nextRole } : m)));
      pushLocalAudit('permission.role_updated', 'AccessControl', `Changed ${member.email} role from ${member.orgRole} to ${nextRole}.`);
      notify(`Updated ${member.displayName} role to ${nextRole}.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not update member role.');
    }
  };

  const navigateToTab = (nextTab: WorkspaceTab) => {
    setNavHistory((prev) => pushHistoryTab(prev, nextTab));
    if (nextTab === 'admin' && !adminLoaded) {
      handleLoadAdminConsole();
    }
  };

  const handleBack = () => setNavHistory((prev) => goHistoryBack(prev));
  const handleForward = () => setNavHistory((prev) => goHistoryForward(prev));
  const handleUp = () => {
    if (tab !== 'overview') {
      navigateToTab('overview');
    }
  };

  const handleRefreshWorkspace = () => {
    if (!isPreviewMode) {
      onSelectOrg(activeOrg);
      notify(`Reloaded ${activeOrg.name} workspace records.`);
    } else {
      notify(`Refreshed ${activeOrg.name} directory view.`);
    }
  };

  const navLinks: { id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
    { id: 'crm', label: industry.customerTerm, icon: Users },
    { id: 'projects', label: industry.projectTerm, icon: Briefcase },
    { id: 'finance', label: 'Finance & Bills', icon: CreditCard },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'appointments', label: industry.appointmentTerm, icon: CalendarClock },
    { id: 'workflows', label: 'Workflows', icon: Workflow },
    { id: 'team', label: 'Team & Support', icon: LifeBuoy },
    { id: 'lab', label: 'Innovation Lab', icon: FlaskConical },
    { id: 'billing', label: 'Plans & Trial', icon: Activity },
    { id: 'settings', label: 'Settings & Export', icon: Settings },
    ...(isAdmin ? [{ id: 'admin' as WorkspaceTab, label: 'Super Admin', icon: Shield }] : []),
  ];

  const explorerEntries = useMemo(
    () =>
      buildWorkspaceExplorerEntries({
        activeOrg,
        industry,
        customers,
        tasks,
        invoices,
        inventory,
        appointments,
        workflows,
        tickets,
        members,
        auditLogs,
        revenueTotal,
      }),
    [
      activeOrg,
      industry,
      customers,
      tasks,
      invoices,
      inventory,
      appointments,
      workflows,
      tickets,
      members,
      auditLogs,
      revenueTotal,
    ],
  );

  const tabCounts: Partial<Record<WorkspaceTab, number>> = {
    crm: customers.length,
    projects: tasks.length,
    finance: invoices.length,
    inventory: inventory.length,
    appointments: appointments.length,
    workflows: workflows.length,
    team: members.length + tickets.length,
    lab: activeOrg.activeModules.length,
    settings: auditLogs.length,
  };

  const quickAccessIds: WorkspaceTab[] = ['overview', 'crm', 'finance', 'workflows'];
  const currentTabLabel = navLinks.find((n) => n.id === tab)?.label ?? 'Command Center';

  return (
    <div className="min-h-screen flex text-slate-900 dark:text-slate-100">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs lg:hidden os-backdrop-enter"
        />
      )}

      {/* OS Tree Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:z-20 w-64 glass-surface border-r border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between p-3.5 transition-transform duration-240 ease-[var(--ease-ios-sheet)] lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-4 overflow-y-auto pr-0.5">
          <div className="flex items-center justify-between px-2 pt-0.5">
            <button
              type="button"
              onClick={onExitToLanding}
              className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white cursor-pointer os-interactive-btn rounded"
            >
              TambeOS
            </button>
            <button
              type="button"
              aria-label="Close workspace sidebar"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer os-interactive-btn"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="OS Explorer tree" className="space-y-3">
            {/* Quick Access */}
            <div className="space-y-0.5">
              <button
                type="button"
                aria-expanded={quickAccessExpanded}
                onClick={() => setQuickAccessExpanded((v) => !v)}
                className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {quickAccessExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>Quick Access</span>
              </button>
              {quickAccessExpanded && (
                <div className="space-y-0.5 pl-2">
                  {navLinks
                    .filter((item) => quickAccessIds.includes(item.id))
                    .map((item) => {
                      const Icon = item.icon;
                      const active = tab === item.id;
                      return (
                        <button
                          key={`qa-${item.id}`}
                          type="button"
                          onClick={() => {
                            navigateToTab(item.id);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer os-interactive-btn ${
                            active
                              ? 'bg-blue-700 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* This Workspace Tree */}
            <div className="space-y-0.5">
              <button
                type="button"
                aria-expanded={workspaceTreeExpanded}
                onClick={() => setWorkspaceTreeExpanded((v) => !v)}
                className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {workspaceTreeExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">This Workspace</span>
              </button>
              {workspaceTreeExpanded && (
                <div className="space-y-0.5 pl-2">
                  {navLinks.map((item) => {
                    const active = tab === item.id;
                    const count = tabCounts[item.id];
                    const isRoot = item.id === 'overview';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          navigateToTab(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 py-1.5 rounded-xl text-xs font-medium cursor-pointer os-interactive-btn ${
                          isRoot ? 'px-2.5' : 'pl-4 pr-2.5'
                        } ${
                          active
                            ? 'bg-sky-500/15 dark:bg-white/10 ring-1 ring-inset ring-sky-500/60 dark:ring-slate-300/50 text-slate-950 dark:text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {isRoot ? (
                            <HardDrive className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                          ) : (
                            <Folder
                              className="w-3.5 h-3.5 shrink-0 fill-amber-400/90 text-amber-500 dark:fill-amber-400/85 dark:text-amber-300"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{isRoot ? activeOrg.name : item.label}</span>
                        </span>
                        {typeof count === 'number' && (
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mounted Workspaces / Drives */}
            <div className="space-y-0.5">
              <button
                type="button"
                aria-expanded={drivesExpanded}
                onClick={() => setDrivesExpanded((v) => !v)}
                className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {drivesExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>Mounted Workspaces</span>
              </button>
              {drivesExpanded && (
                <div className="space-y-1 pl-2">
                  {organizations.map((org) => {
                    const isCurrentOrg = org.id === activeOrg.id;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          onSelectOrg(org);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs cursor-pointer os-interactive-btn ${
                          isCurrentOrg
                            ? 'glass-subtle text-slate-950 dark:text-white font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <HardDrive
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isCurrentOrg ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{org.name}</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                          {org.currency}
                        </span>
                      </button>
                    );
                  })}
                  <p className="px-2.5 pt-0.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {industry.name}
                  </p>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2">
          {isPreviewMode ? (
            <button
              type="button"
              onClick={onExitToAuth}
              className="w-full py-2.5 px-3 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer os-interactive-btn"
            >
              Sign In to Save to Cloud
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signOutUser()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer os-interactive-btn"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* OS Explorer Top Bar & Breadcrumb Address Track */}
        <div className="sticky top-0 z-30 px-3 sm:px-6 pt-2.5 sm:pt-3 pointer-events-none">
          <header className="pointer-events-auto min-h-14 sm:min-h-15 py-2 glass-elevated rounded-2xl px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
            {/* Left Navigation History Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Open workspace navigation"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 cursor-pointer os-interactive-btn"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Back"
                title="Back (Alt+Left)"
                disabled={!canGoBack}
                onClick={handleBack}
                className="p-1.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-35 cursor-pointer os-interactive-btn"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Forward"
                title="Forward (Alt+Right)"
                disabled={!canGoForward}
                onClick={handleForward}
                className="hidden sm:inline-flex p-1.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-35 cursor-pointer os-interactive-btn"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Up to Command Center"
                title="Up (Alt+Up)"
                disabled={!canGoUp}
                onClick={handleUp}
                className="hidden sm:inline-flex p-1.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-35 cursor-pointer os-interactive-btn"
              >
                <ArrowUp className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* OS Address Breadcrumb Bar */}
            <nav
              aria-label="Explorer address path"
              className="flex-1 min-w-0 h-9 glass-subtle rounded-xl px-2.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-1 min-w-0 text-xs overflow-hidden">
                <HardDrive className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0 hidden md:inline" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => navigateToTab('overview')}
                  className="hidden md:inline text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white px-1 py-0.5 rounded hover:bg-slate-200/50 dark:hover:bg-slate-800/60 truncate cursor-pointer"
                >
                  This Workspace
                </button>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => navigateToTab('overview')}
                  className="text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white px-1 py-0.5 rounded hover:bg-slate-200/50 dark:hover:bg-slate-800/60 truncate cursor-pointer font-medium"
                >
                  {activeOrg.name}
                </button>
                {tab !== 'overview' && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-slate-950 dark:text-white truncate px-1">
                      {currentTabLabel}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                aria-label="Refresh workspace directory"
                onClick={handleRefreshWorkspace}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60 shrink-0 cursor-pointer os-interactive-btn"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </nav>

            {/* Right Search & OS Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="relative hidden md:block w-44 lg:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <label htmlFor="ws-universal-search" className="sr-only">Universal search</label>
                <input
                  id="ws-universal-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${activeOrg.name}...`}
                  className="w-full h-9 pl-8 pr-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 text-xs os-input-control"
                />
              </div>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open command palette"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl glass-subtle text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-slate-800/80 whitespace-nowrap shrink-0 cursor-pointer os-interactive-btn"
              >
                <Command className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Quick Jump</span>
                <span className="font-mono text-[10px] text-slate-400 hidden xl:inline">⌘K</span>
              </button>

              <button
                type="button"
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                onClick={onToggleDarkMode}
                className="p-2 h-9 w-9 flex items-center justify-center rounded-xl glass-subtle text-slate-700 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-slate-800/80 cursor-pointer os-interactive-btn"
              >
                {darkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </header>
        </div>

        {/* Preview Notice or Trial Status */}
        {isPreviewMode && (
          <div className="mx-3 sm:mx-6 mt-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/80 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
            <span>
              Interactive Preview Mode (Unsaved) — Changes remain in memory only until you sign in with Google.
            </span>
            <button
              type="button"
              onClick={onExitToAuth}
              className="font-semibold underline cursor-pointer os-interactive-btn"
            >
              Sign in to persist data
            </button>
          </div>
        )}

        {/* Search Results Dropdown */}
        {searchQuery.trim() && (
          <div className="mx-4 sm:mx-6 mt-4 glass-elevated rounded-2xl p-4 space-y-2 os-dialog-enter">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Universal Search Results ({searchResults.length})</span>
              <button type="button" onClick={() => setSearchQuery('')} className="underline cursor-pointer os-interactive-btn">Clear</button>
            </div>
            {searchResults.length === 0 ? (
              <p className="text-xs text-slate-500">No matching records in {activeOrg.name}.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {searchResults.map((hit) => (
                  <div key={`${hit.module}-${hit.id}`} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{hit.title}</span>
                      <span className="text-slate-500"> · {hit.module} · {hit.subtitle}</span>
                    </div>
                    <span className="font-mono text-slate-600 dark:text-slate-300">{hit.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Banners */}
        {(statusBanner || errorBanner) && (
          <div className="px-4 sm:px-6 pt-4 space-y-2">
            {statusBanner && (
              <div className="p-3 rounded-xl bg-emerald-50/95 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3 os-view-enter">
                <span>{statusBanner}</span>
                <button type="button" onClick={() => setStatusBanner(null)} className="underline cursor-pointer shrink-0">Dismiss</button>
              </div>
            )}
            {errorBanner && (
              <div role="alert" className="p-3 rounded-xl bg-red-50/95 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-900 dark:text-red-200 flex items-center justify-between gap-3 break-words os-view-enter">
                <span className="min-w-0 break-words">{errorBanner}</span>
                <button type="button" onClick={() => setErrorBanner(null)} className="underline cursor-pointer shrink-0">Dismiss</button>
              </div>
            )}
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6">
          <div key={tab} className="space-y-6 os-view-enter">
          {/* OVERVIEW COMMAND CENTER & EXPLORER DIRECTORY */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                    {industry.name} Command Center
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeOrg.planId.toUpperCase()} Plan · {activeOrg.country} ({activeOrg.timezone})
                  </p>
                </div>
              </div>

              {trial.isTrialing && (
                <div className="glass-surface rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs space-y-0.5">
                    <p className="font-semibold text-slate-950 dark:text-white">
                      30-Day Free Trial · {trial.daysRemaining} days remaining ({trial.startLabel} to {trial.endLabel})
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">{trial.policyNotice}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToTab('billing')}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium whitespace-nowrap cursor-pointer os-interactive-btn"
                  >
                    Manage Subscription
                  </button>
                </div>
              )}

              <ExplorerDirectory
                entries={explorerEntries}
                orgName={activeOrg.name}
                viewMode={explorerViewMode}
                onChangeViewMode={setExplorerViewMode}
                onOpenTarget={(target) => navigateToTab(target)}
                onNewRecord={() => navigateToTab('crm')}
                onExportJson={handleDownloadJsonExport}
                canWrite={canWriteCustomers}
              />

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{industry.customerTerm}</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">{customers.length}</p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{opsMetrics.activePipelineCount} active / qualified</p>
                </div>
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Collected Revenue</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatCurrency(revenueTotal, activeOrg.currency)}</p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    {formatCurrency(profitability.pendingReceivables, activeOrg.currency)} pending
                  </p>
                </div>
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Open {industry.projectTerm}</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">{openTasksCount}</p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{opsMetrics.taskCompletionPct}% completion rate</p>
                </div>
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Low Stock SKUs</p>
                  <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${lowStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                    {lowStockCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{opsMetrics.scheduledAppointmentsCount} upcoming slots</p>
                </div>
              </div>

              {/* Deterministic Financial Profitability Summary (Minor-Unit Precision) */}
              <div className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-slate-800/70">
                <div className="sm:pr-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Verified Paid Invoices ({profitability.paidInvoiceCount})</p>
                  <p className="mt-1 font-display text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(profitability.paidRevenue, activeOrg.currency)}
                  </p>
                </div>
                <div className="pt-3 sm:pt-0 sm:px-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Recorded Expenses</p>
                  <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(profitability.recordedExpenses, activeOrg.currency)}
                  </p>
                </div>
                <div className="pt-3 sm:pt-0 sm:pl-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Net Cashflow (Minor-Unit Exact)</p>
                  <p className={`mt-1 font-display text-lg font-bold tabular-nums ${profitability.netProfit < 0 ? 'text-red-600 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'}`}>
                    {formatCurrency(profitability.netProfit, activeOrg.currency)}
                  </p>
                </div>
              </div>

              {/* Unified Operational Timeline */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold">Unified Operational Timeline</h2>
                  {auditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">Activity across CRM, Tasks, Finance, and Settings appears here chronologically.</p>
                  ) : (
                    <ul className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                      {auditLogs.slice(0, 8).map((log) => (
                        <li key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">{log.summary}</p>
                            <p className="text-slate-500">{log.module} · {log.actorEmail}</p>
                          </div>
                          <span className="font-mono text-[11px] text-slate-400 shrink-0">{log.action}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold">Active Cross-Module Rules</h2>
                  <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {workflows.slice(0, 4).map((wf) => (
                      <div key={wf.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold">{wf.name}</p>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">{wf.runsCount} runs</span>
                        </div>
                        <p className="text-[11px] text-slate-500">{wf.triggerModule} → {wf.actionModule}: {wf.actionDescription}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* CRM MODULE */}
          {tab === 'crm' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">{industry.customerTerm} & Pipeline</h1>
              <form onSubmit={handleAddCustomer} className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium mb-1">Full Name</label>
                  <input id="c-name" value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} placeholder="Name" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium mb-1">Email</label>
                  <input id="c-email" type="email" value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} placeholder="email@company.in" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-medium mb-1">Phone</label>
                  <input id="c-phone" value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} placeholder="+91..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="c-company" className="block text-xs font-medium mb-1">Company</label>
                  <input id="c-company" value={custForm.company} onChange={(e) => setCustForm({ ...custForm, company: e.target.value })} placeholder="Organization" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="c-val" className="block text-xs font-medium mb-1">Value ({activeOrg.currency})</label>
                  <input id="c-val" type="number" min="0" value={custForm.value} onChange={(e) => setCustForm({ ...custForm, value: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                </div>
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer os-interactive-btn"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{busyAction === 'customer' ? 'Saving...' : 'Add Record'}</span>
                </button>
              </form>

              <div className="glass-surface rounded-2xl overflow-x-auto">
                {customers.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No {industry.customerTerm.toLowerCase()} added yet. Use the form above to create your first record.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs min-w-[680px]">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <tr>
                        <th className="py-3 px-4">Name</th>
                        <th className="py-3 px-4">Company</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Stage</th>
                        <th className="py-3 px-4 text-right">Value</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                      {customers.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-100/60 dark:hover:bg-slate-900/50">
                          <td className="py-3 px-4 font-semibold">{c.name}</td>
                          <td className="py-3 px-4">{c.company || '—'}</td>
                          <td className="py-3 px-4 text-slate-500">{c.email || c.phone || '—'}</td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => handleAdvanceCustomer(c)}
                              className="font-mono text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              {c.stage}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(c.value, activeOrg.currency)}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              aria-label={`Delete ${c.name}`}
                              onClick={() => handleDeleteRecord('customers', c.id, c.name)}
                              className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* PROJECTS & TASKS */}
          {tab === 'projects' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">{industry.projectTerm} & Tasks</h1>
              <form onSubmit={handleAddTask} className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label htmlFor="t-proj" className="block text-xs font-medium mb-1">Project</label>
                  <input id="t-proj" value={taskForm.project} onChange={(e) => setTaskForm({ ...taskForm, project: e.target.value })} placeholder="Project name" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="t-title" className="block text-xs font-medium mb-1">Task Title</label>
                  <input id="t-title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="Actionable deliverable..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="t-prio" className="block text-xs font-medium mb-1">Priority</label>
                  <select id="t-prio" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as 'low' | 'medium' | 'high' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                >
                  {busyAction === 'task' ? 'Saving...' : '+ Add Task'}
                </button>
              </form>

              <div className="glass-surface rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Project</th>
                      <th className="py-3 px-4">Deliverable</th>
                      <th className="py-3 px-4">Priority</th>
                      <th className="py-3 px-4">Status (Click to cycle)</th>
                      <th className="py-3 px-4 text-right">Due</th>
                      <th className="py-3 px-4 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {tasks.map((t) => (
                      <tr key={t.id}>
                        <td className="py-3 px-4 font-medium">{t.project}</td>
                        <td className="py-3 px-4 font-semibold">{t.title}</td>
                        <td className="py-3 px-4">{t.priority}</td>
                        <td className="py-3 px-4">
                          <button type="button" onClick={() => handleCycleTaskStatus(t)} className="font-mono text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
                            {t.status}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{t.dueDate}</td>
                        <td className="py-3 px-4 text-right">
                          <button type="button" aria-label={`Delete ${t.title}`} onClick={() => handleDeleteRecord('tasks', t.id, t.title)} className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer">
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* FINANCE */}
          {tab === 'finance' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Finance, Invoices & Quotations</h1>
              <form onSubmit={handleAddFinance} className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label htmlFor="f-ref" className="block text-xs font-medium mb-1">Reference</label>
                  <input id="f-ref" value={finForm.reference} onChange={(e) => setFinForm({ ...finForm, reference: e.target.value })} placeholder="INV-2026-105" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                </div>
                <div>
                  <label htmlFor="f-kind" className="block text-xs font-medium mb-1">Type</label>
                  <select id="f-kind" value={finForm.kind} onChange={(e) => setFinForm({ ...finForm, kind: e.target.value as 'invoice' | 'quotation' | 'expense' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    <option value="invoice">Invoice</option>
                    <option value="quotation">Quotation</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="f-cp" className="block text-xs font-medium mb-1">Counterparty</label>
                  <input id="f-cp" value={finForm.counterparty} onChange={(e) => setFinForm({ ...finForm, counterparty: e.target.value })} placeholder="Client or Vendor" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="f-amt" className="block text-xs font-medium mb-1">Amount ({activeOrg.currency})</label>
                  <input id="f-amt" type="number" min="0" value={finForm.amount} onChange={(e) => setFinForm({ ...finForm, amount: e.target.value })} placeholder="12500" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                </div>
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                >
                  {busyAction === 'finance' ? 'Recording...' : '+ Record Entry'}
                </button>
              </form>

              <div className="glass-surface rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Counterparty</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-3 px-4 font-mono font-semibold">{inv.reference}</td>
                        <td className="py-3 px-4">{inv.kind}</td>
                        <td className="py-3 px-4">{inv.counterparty}</td>
                        <td className="py-3 px-4">
                          {inv.status === 'paid' ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">Paid (Locked)</span>
                          ) : (
                            <button type="button" onClick={() => handleMarkInvoicePaid(inv)} className="text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
                              {inv.status} · Mark Paid
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(inv.amount, inv.currency)}</td>
                        <td className="py-3 px-4 text-right">
                          <button type="button" aria-label={`Delete ${inv.reference}`} onClick={() => handleDeleteRecord('invoices', inv.id, inv.reference)} className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer">
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INVENTORY */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Inventory, Warehouse & Suppliers</h1>
              <form onSubmit={handleAddInventory} className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
                <div>
                  <label htmlFor="i-sku" className="block text-xs font-medium mb-1">SKU</label>
                  <input id="i-sku" value={invForm.sku} onChange={(e) => setInvForm({ ...invForm, sku: e.target.value })} placeholder="TB-01" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="i-name" className="block text-xs font-medium mb-1">Item Name</label>
                  <input id="i-name" value={invForm.name} onChange={(e) => setInvForm({ ...invForm, name: e.target.value })} placeholder="Product or consumable" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="i-sup" className="block text-xs font-medium mb-1">Supplier</label>
                  <input id="i-sup" value={invForm.supplier} onChange={(e) => setInvForm({ ...invForm, supplier: e.target.value })} placeholder="Vendor" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="i-stk" className="block text-xs font-medium mb-1">Initial Stock</label>
                  <input id="i-stk" type="number" min="0" value={invForm.stock} onChange={(e) => setInvForm({ ...invForm, stock: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                </div>
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                >
                  {busyAction === 'inventory' ? 'Saving...' : '+ Add SKU'}
                </button>
              </form>

              <div className="glass-surface rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Item</th>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4 text-right">Unit Price</th>
                      <th className="py-3 px-4 text-right">Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {inventory.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 px-4 font-mono">{item.sku}</td>
                        <td className="py-3 px-4 font-semibold">
                          {item.name}
                          {item.stock <= item.reorderLevel && (
                            <span className="ml-2 text-amber-700 dark:text-amber-400 font-normal">· Reorder</span>
                          )}
                        </td>
                        <td className="py-3 px-4">{item.supplier}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{item.stock}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(item.unitPrice, activeOrg.currency)}</td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button type="button" aria-label={`Decrease stock for ${item.name}`} onClick={() => handleAdjustStock(item, -1)} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer">-1</button>
                          <button type="button" aria-label={`Increase stock for ${item.name}`} onClick={() => handleAdjustStock(item, 1)} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer">+1</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* APPOINTMENTS */}
          {tab === 'appointments' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">{industry.appointmentTerm}</h1>
              <form onSubmit={handleAddAppointment} className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label htmlFor="a-client" className="block text-xs font-medium mb-1">Client</label>
                  <input id="a-client" value={apptForm.clientName} onChange={(e) => setApptForm({ ...apptForm, clientName: e.target.value })} placeholder="Client name" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="a-srv" className="block text-xs font-medium mb-1">Service</label>
                  <input id="a-srv" value={apptForm.serviceName} onChange={(e) => setApptForm({ ...apptForm, serviceName: e.target.value })} placeholder="Consultation / Session" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="a-staff" className="block text-xs font-medium mb-1">Staff</label>
                  <input id="a-staff" value={apptForm.staffName} onChange={(e) => setApptForm({ ...apptForm, staffName: e.target.value })} placeholder="Assignee" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="a-at" className="block text-xs font-medium mb-1">Slot</label>
                  <input id="a-at" value={apptForm.scheduledAt} onChange={(e) => setApptForm({ ...apptForm, scheduledAt: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                </div>
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                >
                  {busyAction === 'appointment' ? 'Scheduling...' : '+ Schedule'}
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appointments.map((a) => (
                  <div key={a.id} className="glass-surface rounded-xl p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm">{a.clientName} · {a.serviceName}</p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">{a.scheduledAt} ({a.durationMins}m) · {a.staffName}</p>
                    </div>
                    {a.status === 'completed' ? (
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Completed</span>
                    ) : (
                      <button type="button" onClick={() => handleCompleteAppointment(a)} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium cursor-pointer">
                        Complete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WORKFLOWS */}
          {tab === 'workflows' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Cross-Module Workflow Engine</h1>
              <form onSubmit={handleAddWorkflow} className="glass-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label htmlFor="w-name" className="block text-xs font-medium mb-1">Rule Name</label>
                  <input id="w-name" value={wfForm.name} onChange={(e) => setWfForm({ ...wfForm, name: e.target.value })} placeholder="e.g. Auto-task on new VIP lead" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                </div>
                <div>
                  <label htmlFor="w-trig" className="block text-xs font-medium mb-1">Trigger Module</label>
                  <select id="w-trig" value={wfForm.triggerModule} onChange={(e) => setWfForm({ ...wfForm, triggerModule: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    <option value="CRM">CRM</option>
                    <option value="Appointments">Appointments</option>
                    <option value="Inventory">Inventory</option>
                    <option value="Tasks">Tasks</option>
                    <option value="Tickets">Tickets</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="w-act" className="block text-xs font-medium mb-1">Action Module</label>
                  <select id="w-act" value={wfForm.actionModule} onChange={(e) => setWfForm({ ...wfForm, actionModule: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    <option value="Finance">Finance</option>
                    <option value="Tasks">Tasks</option>
                    <option value="Approvals">Approvals</option>
                    <option value="CRM">CRM</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                >
                  {busyAction === 'workflow' ? 'Saving...' : '+ Save Rule'}
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {workflows.map((wf) => (
                  <div key={wf.id} className="glass-surface rounded-xl p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-semibold text-sm">{wf.name}</p>
                      <p className="text-xs text-slate-500">
                        When {wf.triggerModule} ({wf.triggerEvent}) → {wf.actionModule}: {wf.actionDescription}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">Executed {wf.runsCount} times</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRunWorkflowTest(wf)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                    >
                      Trigger Run
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TEAM & SUPPORT */}
          {tab === 'team' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="glass-surface rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold">Team, HR & Role Permissions</h2>
                  <span className="text-xs text-slate-500">Your Role: {effectiveRole ?? 'guest'}</span>
                </div>
                <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input value={memberForm.displayName} onChange={(e) => setMemberForm({ ...memberForm, displayName: e.target.value })} placeholder="Full name" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  <input value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} placeholder="member@company.in" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  <select
                    aria-label="New member role"
                    value={memberForm.orgRole}
                    onChange={(e) => setMemberForm({ ...memberForm, orgRole: e.target.value as 'manager' | 'staff' | 'viewer' })}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="staff">Staff (Read/Write)</option>
                    <option value="manager">Manager (Approve/Delete)</option>
                    <option value="viewer">Viewer (Read-Only)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={Boolean(busyAction)}
                    className="py-2 px-3 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                  >
                    {busyAction === 'member' ? 'Adding...' : '+ Add Seat'}
                  </button>
                </form>
                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                  {members.map((m) => (
                    <div key={m.uid} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{m.displayName}</p>
                        <p className="text-slate-500">{m.email} · {m.department} · {m.status}</p>
                      </div>
                      {m.orgRole === 'owner' || !canManageTeam ? (
                        <span className="font-mono text-slate-600 dark:text-slate-300">{m.orgRole}</span>
                      ) : (
                        <select
                          aria-label={`Change role for ${m.displayName}`}
                          value={m.orgRole}
                          onChange={(e) => handleChangeMemberRole(m, e.target.value as OrgRole)}
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                        >
                          <option value="manager">manager</option>
                          <option value="staff">staff</option>
                          <option value="viewer">viewer</option>
                        </select>
                      )}
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Database-Enforced Access Matrix</p>
                  <p>Owner: full billing, team, and deletion controls · Manager: approvals, workflows, and record deletion · Staff: operational create/edit · Viewer: read-only (mutations blocked in Firestore rules).</p>
                </div>
              </section>

              <section className="glass-surface rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold">Support Tickets</h2>
                <form onSubmit={handleAddTicket} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Issue or request..." className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  <button
                    type="submit"
                    disabled={Boolean(busyAction)}
                    className="py-2 px-3 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold disabled:opacity-60 cursor-pointer os-interactive-btn"
                  >
                    {busyAction === 'ticket' ? 'Logging...' : 'Log Ticket'}
                  </button>
                </form>
                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                  {tickets.map((tk) => (
                    <div key={tk.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{tk.subject}</p>
                        <p className="text-slate-500">{tk.category} · {tk.priority} priority</p>
                      </div>
                      <span className="font-mono">{tk.status}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* IN-WORKSPACE INNOVATION LAB */}
          {tab === 'lab' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Workspace Business Relationship Graph</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Visualizing live authorized entities inside <span className="font-semibold">{activeOrg.name}</span>.
              </p>
              <div className="glass-elevated rounded-2xl p-6 bg-slate-950 text-white overflow-x-auto">
                <svg viewBox="0 0 680 260" className="w-full h-60 min-w-[520px]" role="img" aria-label="Live organization relationship topology">
                  <line x1="340" y1="130" x2="130" y2="55" stroke="#3B82F6" strokeWidth="2" />
                  <line x1="340" y1="130" x2="130" y2="205" stroke="#10B981" strokeWidth="2" />
                  <line x1="340" y1="130" x2="550" y2="55" stroke="#F59E0B" strokeWidth="2" />
                  <line x1="340" y1="130" x2="550" y2="205" stroke="#8B5CF6" strokeWidth="2" />

                  <g transform="translate(260, 100)">
                    <rect width="160" height="60" rx="12" fill="#1D4ED8" />
                    <text x="80" y="27" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700">{activeOrg.name.slice(0, 18)}</text>
                    <text x="80" y="44" textAnchor="middle" fill="#DBEAFE" fontSize="10">{industry.name.slice(0, 22)}</text>
                  </g>

                  {[
                    { x: 50, y: 30, title: industry.customerTerm, count: `${customers.length} records` },
                    { x: 50, y: 180, title: 'Finance', count: `${invoices.length} entries` },
                    { x: 470, y: 30, title: industry.projectTerm, count: `${tasks.length} tasks` },
                    { x: 470, y: 180, title: 'Inventory', count: `${inventory.length} SKUs` },
                  ].map((b) => (
                    <g key={b.title} transform={`translate(${b.x}, ${b.y})`}>
                      <rect width="160" height="50" rx="10" fill="#0F172A" stroke="#334155" />
                      <text x="80" y="22" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="600">{b.title}</text>
                      <text x="80" y="38" textAnchor="middle" fill="#94A3B8" fontSize="10">{b.count}</text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          )}

          {/* BILLING & TRIAL */}
          {tab === 'billing' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Subscription, 30-Day Trial & Billing</h1>
              <div className="glass-surface rounded-2xl p-6 space-y-2">
                <p className="text-sm font-semibold">
                  Current Plan: {activeOrg.planId.toUpperCase()} ({activeOrg.subscriptionStatus})
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{trial.policyNotice}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {SUBSCRIPTION_PLANS.map((plan) => {
                  const isCurrent = activeOrg.planId === plan.id;
                  const price = computePlanPrice(
                    platformConfig?.planOverrides?.[plan.id]?.monthlyInr ?? plan.monthlyInr,
                    activeOrg.currency,
                    activeOrg.billingCycle as BillingCycle,
                  );
                  return (
                    <div key={plan.id} className={`glass-surface rounded-xl p-5 flex flex-col justify-between space-y-4 ${isCurrent ? 'ring-2 ring-blue-700' : ''}`}>
                      <div>
                        <p className="font-display font-bold text-base">{plan.name}</p>
                        <p className="mt-1 font-mono text-xl font-bold tabular-nums">{formatCurrency(price, activeOrg.currency)}/mo</p>
                        <p className="mt-1 text-xs text-slate-500">{plan.maxCustomers.toLocaleString('en-IN')} records · {plan.maxMembers} seats</p>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => {
                          setPendingUpgradePlan(plan.id);
                          setBillingConsentChecked(false);
                        }}
                        className="w-full py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        {isCurrent ? 'Current Plan' : 'Select Plan'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {pendingUpgradePlan && (
                <div className="glass-elevated rounded-2xl p-6 space-y-4 border-2 border-blue-600 os-dialog-enter">
                  <h2 className="font-display text-lg font-bold">
                    Confirm Switch to {pendingUpgradePlan.toUpperCase()}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    TambeOS never executes charges without provider webhook confirmation. Switching to a paid tier activates your 30-day free trial first with explicit consent.
                  </p>
                  {pendingUpgradePlan !== 'free' && (
                    <label className="flex items-start gap-2 text-xs cursor-pointer">
                      <input type="checkbox" checked={billingConsentChecked} onChange={(e) => setBillingConsentChecked(e.target.checked)} className="mt-0.5" />
                      <span>I explicitly consent to start the 30-day free trial for {pendingUpgradePlan} with no automatic card charge upon expiry.</span>
                    </label>
                  )}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={handleConfirmPlanChange}
                      className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                    >
                      {busyAction === 'billing' ? 'Updating...' : 'Confirm Plan Update'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingUpgradePlan(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer os-interactive-btn"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SETTINGS, PORTABILITY & PERSONAL-TO-BUSINESS */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Workspace Settings, Switchboard & Portability</h1>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="glass-surface rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold">Industry Switchboard & Global Locale</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="set-ind" className="block text-xs font-medium mb-1">Industry Blueprint</label>
                      <select
                        id="set-ind"
                        value={activeOrg.industryId}
                        onChange={(e) => handleSwitchIndustry(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      >
                        {INDUSTRY_ECOSYSTEM.map((ind) => (
                          <option key={ind.id} value={ind.id}>{ind.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="set-cur" className="block text-xs font-medium mb-1">Workspace Currency</label>
                      <select
                        id="set-cur"
                        value={activeOrg.currency}
                        onChange={async (e) => {
                          const nextCur = e.target.value as CurrencyCode;
                          try {
                            if (!isPreviewMode) {
                              await updateOrganizationSettings(activeOrg.id, { currency: nextCur }, actor, `Changed currency to ${nextCur}`);
                            }
                            onOrgUpdated({ ...activeOrg, currency: nextCur });
                            notify(`Updated workspace currency to ${nextCur}.`);
                          } catch (err) {
                            fail(err instanceof Error ? err.message : 'Could not update workspace currency.');
                          }
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      >
                        {(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'] as CurrencyCode[]).map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold">Modular Business Builder</p>
                    <div className="grid grid-cols-2 gap-2">
                      {BUSINESS_MODULES.slice(0, 8).map((mod) => {
                        const on = activeOrg.activeModules.includes(mod.id);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => handleToggleOrgModule(mod.id)}
                            className={`px-3 py-2 rounded-lg border text-left text-xs flex items-center gap-2 cursor-pointer ${
                              on ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40' : 'border-slate-200 dark:border-slate-800 text-slate-500'
                            }`}
                          >
                            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${on ? 'text-blue-700 dark:text-blue-400' : 'text-slate-300'}`} aria-hidden="true" />
                            <span className="truncate">{mod.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section className="glass-surface rounded-2xl p-6 space-y-5">
                  <div className="space-y-2">
                    <h2 className="font-display text-base font-bold">Universal Data Export & Portability</h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Download all authorized tenant records in portable JSON (`tambeos-portability-v1`) or CSV format.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button type="button" onClick={handleDownloadJsonExport} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold cursor-pointer">
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download JSON Bundle</span>
                      </button>
                      <button type="button" onClick={handleDownloadCustomersCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer">
                        <span>Export {industry.customerTerm} CSV</span>
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handlePersonalToBusinessTransition} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      <h3 className="font-display text-sm font-bold">Personal-to-Business / New Organization</h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Create an isolated business workspace without losing or overwriting your existing personal data.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input value={bizUpgradeName} onChange={(e) => setBizUpgradeName(e.target.value)} placeholder="New business name" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                      <select value={bizUpgradeIndustry} onChange={(e) => setBizUpgradeIndustry(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                        {INDUSTRY_ECOSYSTEM.map((ind) => (
                          <option key={ind.id} value={ind.id}>{ind.name}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={Boolean(busyAction)}
                      className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer os-interactive-btn"
                    >
                      {busyAction === 'bizUpgrade' ? 'Creating Workspace...' : 'Create Business Workspace'}
                    </button>
                  </form>
                </section>
              </div>
            </div>
          )}

          {/* SUPER ADMIN PANEL (Server/Rules Verified Admin Only) */}
          {tab === 'admin' && isAdmin && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl font-bold">TambeOS Super Admin Operations</h1>
                <button type="button" onClick={handleLoadAdminConsole} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                  Refresh Live Metrics
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500">Registered Users</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{adminUsers.length}</p>
                </div>
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500">Organizations</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{adminOrgs.length}</p>
                </div>
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500">Trialing Orgs</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                    {adminOrgs.filter((o) => o.subscriptionStatus === 'trialing').length}
                  </p>
                </div>
                <div className="glass-surface rounded-xl p-5">
                  <p className="text-xs text-slate-500">Paid Active</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                    {adminOrgs.filter((o) => o.subscriptionStatus === 'active').length}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveAdminConfig} className="glass-surface rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold">Global Pricing Overrides & System Announcement</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="adm-ann" className="block text-xs font-medium mb-1">Public Site Announcement</label>
                    <input id="adm-ann" value={adminAnnouncement} onChange={(e) => setAdminAnnouncement(e.target.value)} placeholder="e.g. India Launch Pricing Live — Free Tier Forever" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  </div>
                  <div>
                    <label htmlFor="adm-starter" className="block text-xs font-medium mb-1">Starter Plan Monthly Price (INR ₹)</label>
                    <input id="adm-starter" type="number" min="0" value={adminStarterPrice} onChange={(e) => setAdminStarterPrice(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                  </div>
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer">
                  Publish Platform Config
                </button>
              </form>
            </div>
          )}
          </div>
        </main>
      </div>

      {/* Global Command Palette (Ctrl/Cmd + K) */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-start justify-center pt-20 px-4 os-backdrop-enter"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global workspace command palette"
            className="glass-elevated w-full max-w-lg rounded-2xl p-4 space-y-3 os-dialog-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <label htmlFor="cmd-palette-input" className="sr-only">Command palette search</label>
              <input
                id="cmd-palette-input"
                autoFocus
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Jump to module, export data, or search records..."
                className="flex-1 bg-transparent text-sm text-slate-950 dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white px-2 py-1 cursor-pointer"
              >
                Esc
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto space-y-3 text-xs">
              <div>
                <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">Workspace Modules</p>
                <div className="grid grid-cols-2 gap-1">
                  {navLinks
                    .filter((item) => !paletteQuery.trim() || item.label.toLowerCase().includes(paletteQuery.toLowerCase()))
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          navigateToTab(item.id);
                          setPaletteOpen(false);
                          setPaletteQuery('');
                        }}
                        className="px-2.5 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 cursor-pointer os-interactive-btn"
                      >
                        {item.label}
                      </button>
                    ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">Quick Actions</p>
                <div className="flex flex-wrap gap-1.5 px-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleDownloadJsonExport();
                      setPaletteOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer os-interactive-btn"
                  >
                    Export JSON Bundle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleDownloadCustomersCsv();
                      setPaletteOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer os-interactive-btn"
                  >
                    Export {industry.customerTerm} CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleDarkMode();
                      setPaletteOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer os-interactive-btn"
                  >
                    Toggle {darkMode ? 'Light' : 'Dark'} Theme
                  </button>
                </div>
              </div>

              {paletteQuery.trim() && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                    Matching Records ({paletteRecordHits.length})
                  </p>
                  {paletteRecordHits.slice(0, 6).map((hit) => (
                    <button
                      key={`${hit.module}-${hit.id}`}
                      type="button"
                      onClick={() => {
                        const map: Record<string, WorkspaceTab> = {
                          CRM: 'crm',
                          Tasks: 'projects',
                          Finance: 'finance',
                          Inventory: 'inventory',
                          Appointments: 'appointments',
                          Tickets: 'team',
                        };
                        navigateToTab(map[hit.module] ?? 'overview');
                        setPaletteOpen(false);
                        setPaletteQuery('');
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                    >
                      <span>
                        <span className="font-semibold">{hit.title}</span>
                        <span className="text-slate-500"> · {hit.module}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{hit.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function createPreviewWorkspaceBundle(industryId = 'salon-beauty'): {
  org: Organization;
  data: WorkspaceShellProps['initialData'];
} {
  const ind = getIndustryById(industryId);
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const orgId = `preview_${ind.id}`;
  const org: Organization = {
    id: orgId,
    name: `${ind.name} Preview`,
    workspaceType: 'business',
    industryId: ind.id,
    country: 'India',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    businessSize: 'small',
    ownerId: 'preview_user',
    planId: 'starter',
    billingCycle: 'monthly',
    subscriptionStatus: 'trialing',
    trialStartedAt: now.toISOString(),
    trialEndsAt: trialEnd.toISOString(),
    trialConsentAccepted: false,
    activeModules: ind.defaultModules,
  };

  return {
    org,
    data: {
      members: [
        { uid: 'preview_user', email: 'founder@tambeos.in', displayName: 'Workspace Owner', orgRole: 'owner', department: 'Executive', status: 'active' },
      ],
      customers: SEED_PREVIEW_DATA.customers.map((c) => ({ ...c, orgId, createdBy: 'preview_user' })),
      tasks: SEED_PREVIEW_DATA.tasks.map((t) => ({ ...t, orgId, createdBy: 'preview_user' })),
      invoices: SEED_PREVIEW_DATA.invoices.map((i) => ({ ...i, orgId, createdBy: 'preview_user' })),
      inventory: SEED_PREVIEW_DATA.inventory.map((i) => ({ ...i, orgId, createdBy: 'preview_user' })),
      appointments: SEED_PREVIEW_DATA.appointments.map((a) => ({ ...a, orgId, createdBy: 'preview_user' })),
      workflows: [
        {
          id: 'wf_preview_1',
          orgId,
          name: ind.sampleWorkflow.name,
          triggerModule: ind.sampleWorkflow.triggerModule,
          triggerEvent: ind.sampleWorkflow.triggerEvent,
          actionModule: ind.sampleWorkflow.actionModule,
          actionDescription: ind.sampleWorkflow.actionDescription,
          enabled: true,
          runsCount: 4,
          createdBy: 'preview_user',
        },
      ],
      tickets: SEED_PREVIEW_DATA.tickets.map((t) => ({ ...t, orgId, createdBy: 'preview_user' })),
      auditLogs: [
        {
          id: 'log_preview_1',
          orgId,
          actorUid: 'preview_user',
          actorEmail: 'founder@tambeos.in',
          action: 'workspace.preview',
          module: 'Onboarding',
          summary: `Loaded ${ind.name} interactive blueprint preview`,
        },
      ],
    },
  };
}
