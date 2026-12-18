import { getIndustryById } from '../data/industries';
import { SEED_PREVIEW_DATA } from '../data/modulesCatalog';
import type {
  AppointmentRecord,
  AuditLog,
  CustomerRecord,
  FinanceRecord,
  InventoryRecord,
  Organization,
  OrganizationMember,
  SupportTicket,
  TaskRecord,
  WorkflowRule,
} from '../types/tambeos';

export interface WorkspaceInitialData {
  members: OrganizationMember[];
  customers: CustomerRecord[];
  tasks: TaskRecord[];
  invoices: FinanceRecord[];
  inventory: InventoryRecord[];
  appointments: AppointmentRecord[];
  workflows: WorkflowRule[];
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
}

export function createPreviewWorkspaceBundle(industryId = 'salon-beauty'): {
  org: Organization;
  data: WorkspaceInitialData;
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
