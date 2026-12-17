export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD';
export type PlanId = 'free' | 'basic' | 'starter' | 'professional' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';
export type WorkspaceType = 'personal' | 'business';
export type BusinessSize = 'solo' | 'micro' | 'small' | 'medium' | 'enterprise';
export type SubscriptionStatus = 'free' | 'trialing' | 'active' | 'canceled' | 'past_due';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  maxIdLength: 128,
  maxNameLength: 120,
  maxEmailLength: 254,
  maxPhoneLength: 40,
  maxNotesLength: 1000,
  maxTitleLength: 200,
  maxSubjectLength: 160,
  maxSummaryLength: 300,
  maxActiveModules: 40,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  country: string;
  role: 'user';
  activeOrgId?: string;
  personalOrgId?: string;
  onboardingCompleted: boolean;
  mfaPreference: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Organization {
  id: string;
  name: string;
  workspaceType: WorkspaceType;
  industryId: string;
  country: string;
  currency: CurrencyCode;
  timezone: string;
  businessSize: BusinessSize;
  ownerId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  subscriptionStatus: SubscriptionStatus;
  trialStartedAt?: string;
  trialEndsAt?: string;
  trialConsentAccepted: boolean;
  activeModules: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrganizationMember {
  uid: string;
  email: string;
  displayName: string;
  orgRole: 'owner' | 'manager' | 'staff' | 'viewer';
  department: string;
  status: 'active' | 'invited';
  joinedAt?: unknown;
}

export interface CustomerRecord {
  id: string;
  orgId: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  stage: 'lead' | 'qualified' | 'active' | 'retained';
  value: number;
  notes: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskRecord {
  id: string;
  orgId: string;
  project: string;
  title: string;
  assignee: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'review' | 'done';
  dueDate: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinanceRecord {
  id: string;
  orgId: string;
  reference: string;
  kind: 'invoice' | 'quotation' | 'expense';
  counterparty: string;
  amount: number;
  currency: CurrencyCode;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  dueDate: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryRecord {
  id: string;
  orgId: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  stock: number;
  reorderLevel: number;
  unitPrice: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppointmentRecord {
  id: string;
  orgId: string;
  clientName: string;
  serviceName: string;
  staffName: string;
  scheduledAt: string;
  durationMins: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkflowRule {
  id: string;
  orgId: string;
  name: string;
  triggerModule: string;
  triggerEvent: string;
  actionModule: string;
  actionDescription: string;
  enabled: boolean;
  runsCount: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportTicket {
  id: string;
  orgId: string;
  subject: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  requesterEmail: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  orgId: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  module: string;
  summary: string;
  createdAt?: unknown;
}

export interface PlatformPublicConfig {
  announcement: string;
  featureFlags: string[];
  planOverrides: Partial<Record<PlanId, { monthlyInr?: number; maxCustomers?: number; maxMembers?: number }>>;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface IndustryTemplate {
  id: string;
  name: string;
  category: string;
  summary: string;
  customerTerm: string;
  appointmentTerm: string;
  projectTerm: string;
  defaultModules: string[];
  sensitiveComplianceNote?: string;
  sampleWorkflow: {
    name: string;
    triggerModule: string;
    triggerEvent: string;
    actionModule: string;
    actionDescription: string;
  };
}

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  audience: string;
  monthlyInr: number;
  suggestedRange: string;
  annualDiscountPct: number;
  maxCustomers: number;
  maxMembers: number;
  maxWorkflows: number;
  storageQuota: string;
  moduleAccess: string;
  features: string[];
  recommended?: boolean;
}
