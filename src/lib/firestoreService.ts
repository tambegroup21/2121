import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { getIndustryById } from '../data/industries';
import {
  type AppointmentRecord,
  type AuditLog,
  type BusinessSize,
  type CurrencyCode,
  type CustomerRecord,
  type FinanceRecord,
  type InventoryRecord,
  type Organization,
  type OrganizationMember,
  type PlanId,
  type PlatformPublicConfig,
  type SupportTicket,
  type TaskRecord,
  type UserProfile,
  type WorkflowRule,
  type WorkspaceType,
} from '../types/tambeos';
import { enforceRateLimit, generateSecureId, isSafeDocumentId } from '../utils/rateLimit';
import { db, handleFirestoreError, OperationType } from './firebase';

type OrgSubcollection =
  | 'customers'
  | 'tasks'
  | 'invoices'
  | 'inventory'
  | 'appointments'
  | 'workflows'
  | 'tickets';

const ALLOWED_UPDATE_FIELDS: Record<OrgSubcollection, readonly string[]> = {
  customers: ['name', 'email', 'phone', 'company', 'stage', 'value', 'notes'],
  tasks: ['project', 'title', 'assignee', 'priority', 'status', 'dueDate'],
  invoices: ['reference', 'kind', 'counterparty', 'amount', 'currency', 'status', 'dueDate'],
  inventory: ['sku', 'name', 'category', 'supplier', 'stock', 'reorderLevel', 'unitPrice'],
  appointments: ['clientName', 'serviceName', 'staffName', 'scheduledAt', 'durationMins', 'status'],
  workflows: ['name', 'triggerModule', 'triggerEvent', 'actionModule', 'actionDescription', 'enabled', 'runsCount'],
  tickets: ['subject', 'category', 'priority', 'status'],
};

const ALLOWED_ORG_UPDATE_FIELDS = new Set([
  'name',
  'industryId',
  'country',
  'currency',
  'timezone',
  'businessSize',
  'planId',
  'billingCycle',
  'subscriptionStatus',
  'trialStartedAt',
  'trialEndsAt',
  'trialConsentAccepted',
  'activeModules',
]);

function assertSafeId(id: string, label: string): void {
  if (!isSafeDocumentId(id)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
}

function sanitizeAllowedUpdates(
  subcollection: OrgSubcollection,
  updates: Record<string, unknown>,
): Record<string, unknown> {
  const allowed = new Set(ALLOWED_UPDATE_FIELDS[subcollection]);
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(updates)) {
    if (allowed.has(key) && value !== undefined) {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

function sanitizeOrganizationUpdates(updates: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(updates)) {
    if (!ALLOWED_ORG_UPDATE_FIELDS.has(key) || value === undefined) continue;
    if (key === 'subscriptionStatus' && value !== 'free' && value !== 'trialing' && value !== 'canceled') {
      throw new Error('Paid subscription activation requires verified payment confirmation.');
    }
    if (key === 'activeModules' && Array.isArray(value)) {
      sanitized[key] = value.slice(0, 40);
    } else if (typeof value === 'string') {
      sanitized[key] = value.trim().slice(0, 120);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export async function getPublicPlatformConfig(): Promise<PlatformPublicConfig | null> {
  const path = 'platformConfig/public';
  try {
    const snap = await getDoc(doc(db, 'platformConfig', 'public'));
    return snap.exists() ? (snap.data() as PlatformPublicConfig) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePublicPlatformConfig(
  config: Omit<PlatformPublicConfig, 'updatedAt'>,
): Promise<void> {
  const path = 'platformConfig/public';
  enforceRateLimit('firestore:admin-config', 10, 60_000, 'Too many configuration saves.');
  try {
    await setDoc(doc(db, 'platformConfig', 'public'), {
      announcement: config.announcement.slice(0, 300),
      featureFlags: config.featureFlags.slice(0, 30),
      planOverrides: config.planOverrides,
      updatedBy: config.updatedBy.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  assertSafeId(user.uid, 'user');
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const safeDisplayName = (
      user.displayName?.trim() ||
      user.email?.split('@')[0]?.trim() ||
      'TambeOS User'
    ).slice(0, 120);
    const profile: UserProfile = {
      uid: user.uid,
      email: (user.email ?? 'user@tambeos.app').slice(0, 254),
      displayName: safeDisplayName,
      country: 'India',
      role: 'user',
      onboardingCompleted: false,
      mfaPreference: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserOrganizations(uid: string): Promise<Organization[]> {
  assertSafeId(uid, 'user');
  const path = 'organizations';
  try {
    const q = query(
      collection(db, 'organizations'),
      where('ownerId', '==', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Organization);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createWorkspaceFromOnboarding(params: {
  user: User;
  displayName: string;
  country: string;
  currency: CurrencyCode;
  timezone: string;
  workspaceType: WorkspaceType;
  businessName: string;
  industryId: string;
  businessSize: BusinessSize;
  selectedModules: string[];
  planId: PlanId;
  startTrial: boolean;
}): Promise<Organization> {
  enforceRateLimit('firestore:onboarding', 3, 60_000, 'Workspace creation rate limit reached.');
  assertSafeId(params.user.uid, 'user');

  const orgId = generateSecureId(params.workspaceType === 'personal' ? 'pers' : 'org');
  const orgPath = `organizations/${orgId}`;
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const industry = getIndustryById(params.industryId);

  const safeCountry = params.country.trim().slice(0, 64) || 'India';
  const safeTimezone = params.timezone.trim().slice(0, 64) || 'Asia/Kolkata';

  const org: Organization = {
    id: orgId,
    name: params.businessName.trim().slice(0, 120) || (params.workspaceType === 'personal' ? 'Personal Workspace' : 'My TambeOS Business'),
    workspaceType: params.workspaceType,
    industryId: industry.id,
    country: safeCountry,
    currency: params.currency,
    timezone: safeTimezone,
    businessSize: params.businessSize,
    ownerId: params.user.uid,
    planId: params.planId,
    billingCycle: 'monthly',
    subscriptionStatus: params.startTrial && params.planId !== 'free' ? 'trialing' : 'free',
    trialStartedAt: params.startTrial && params.planId !== 'free' ? now.toISOString() : '',
    trialEndsAt: params.startTrial && params.planId !== 'free' ? trialEnd.toISOString() : '',
    trialConsentAccepted: false,
    activeModules: params.selectedModules.slice(0, 40),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await ensureUserProfile(params.user);
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId), org);

    const member: OrganizationMember = {
      uid: params.user.uid,
      email: (params.user.email ?? 'owner@tambeos.app').slice(0, 254),
      displayName: params.displayName.slice(0, 120),
      orgRole: 'owner',
      department: 'Executive',
      status: 'active',
      joinedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'organizations', orgId, 'members', params.user.uid), member);

    const wfId = generateSecureId('wf');
    const wf: WorkflowRule = {
      id: wfId,
      orgId,
      name: industry.sampleWorkflow.name.slice(0, 140),
      triggerModule: industry.sampleWorkflow.triggerModule.slice(0, 64),
      triggerEvent: industry.sampleWorkflow.triggerEvent.slice(0, 120),
      actionModule: industry.sampleWorkflow.actionModule.slice(0, 64),
      actionDescription: industry.sampleWorkflow.actionDescription.slice(0, 200),
      enabled: true,
      runsCount: 0,
      createdBy: params.user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'organizations', orgId, 'workflows', wfId), wf);

    const logId = generateSecureId('log');
    const log: AuditLog = {
      id: logId,
      orgId,
      actorUid: params.user.uid,
      actorEmail: (params.user.email ?? '').slice(0, 254),
      action: 'workspace.provisioned',
      module: 'Onboarding',
      summary: `Provisioned ${params.workspaceType} workspace (${industry.name}) on ${params.planId} plan.`,
      createdAt: serverTimestamp(),
    };
    batch.set(doc(db, 'organizations', orgId, 'auditLogs', logId), log);

    const userUpdate: Record<string, unknown> = {
      displayName: params.displayName.slice(0, 120),
      country: safeCountry,
      activeOrgId: orgId,
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    };
    if (params.workspaceType === 'personal') {
      userUpdate.personalOrgId = orgId;
    }
    batch.update(doc(db, 'users', params.user.uid), userUpdate);

    await batch.commit();
    return org;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, orgPath);
  }
}

export async function updateOrganizationSettings(
  orgId: string,
  updates: Partial<Pick<Organization, 'name' | 'industryId' | 'country' | 'currency' | 'timezone' | 'businessSize' | 'planId' | 'billingCycle' | 'subscriptionStatus' | 'trialStartedAt' | 'trialEndsAt' | 'trialConsentAccepted' | 'activeModules'>>,
  actor: { uid: string; email: string },
  auditSummary: string,
): Promise<void> {
  assertSafeId(orgId, 'organization');
  assertSafeId(actor.uid, 'actor');
  enforceRateLimit(`firestore:write:${orgId}`, 30, 10_000);
  const safeUpdates = sanitizeOrganizationUpdates(updates as Record<string, unknown>);
  if (Object.keys(safeUpdates).length === 0) {
    throw new Error('No permitted organization settings provided.');
  }
  const path = `organizations/${orgId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId), {
      ...safeUpdates,
      updatedAt: serverTimestamp(),
    });
    const logId = generateSecureId('log');
    batch.set(doc(db, 'organizations', orgId, 'auditLogs', logId), {
      id: logId,
      orgId,
      actorUid: actor.uid,
      actorEmail: actor.email.slice(0, 254),
      action: 'organization.updated',
      module: 'Settings',
      summary: auditSummary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadOrganizationWorkspace(orgId: string) {
  assertSafeId(orgId, 'organization');
  const sub = async <T>(name: string, orderField = 'createdAt'): Promise<T[]> => {
    const path = `organizations/${orgId}/${name}`;
    try {
      const q = query(
        collection(db, 'organizations', orgId, name),
        orderBy(orderField, 'desc'),
        limit(100),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [members, customers, tasks, invoices, inventory, appointments, workflows, tickets, auditLogs] =
    await Promise.all([
      sub<OrganizationMember>('members', 'joinedAt'),
      sub<CustomerRecord>('customers'),
      sub<TaskRecord>('tasks'),
      sub<FinanceRecord>('invoices'),
      sub<InventoryRecord>('inventory'),
      sub<AppointmentRecord>('appointments'),
      sub<WorkflowRule>('workflows'),
      sub<SupportTicket>('tickets'),
      sub<AuditLog>('auditLogs'),
    ]);

  return {
    members,
    customers,
    tasks,
    invoices,
    inventory,
    appointments,
    workflows,
    tickets,
    auditLogs,
  };
}

export async function addOrgRecord<T extends object>(
  orgId: string,
  subcollection: OrgSubcollection,
  idPrefix: string,
  payload: Omit<T, 'id' | 'orgId' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; email: string },
  auditAction: string,
  auditSummary: string,
): Promise<T> {
  assertSafeId(orgId, 'organization');
  assertSafeId(actor.uid, 'actor');
  enforceRateLimit(`firestore:write:${orgId}`, 30, 10_000);

  const id = generateSecureId(idPrefix);
  const path = `organizations/${orgId}/${subcollection}/${id}`;
  const fullRecord = {
    ...payload,
    id,
    orgId,
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId, subcollection, id), fullRecord);
    const logId = generateSecureId('log');
    batch.set(doc(db, 'organizations', orgId, 'auditLogs', logId), {
      id: logId,
      orgId,
      actorUid: actor.uid,
      actorEmail: actor.email.slice(0, 254),
      action: auditAction.slice(0, 80),
      module: subcollection.slice(0, 64),
      summary: auditSummary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { ...fullRecord, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as unknown as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrgRecord(
  orgId: string,
  subcollection: OrgSubcollection,
  id: string,
  updates: Record<string, unknown>,
): Promise<void> {
  assertSafeId(orgId, 'organization');
  assertSafeId(id, 'record');
  enforceRateLimit(`firestore:write:${orgId}`, 30, 10_000);

  const safeUpdates = sanitizeAllowedUpdates(subcollection, updates);
  const path = `organizations/${orgId}/${subcollection}/${id}`;
  try {
    await updateDoc(doc(db, 'organizations', orgId, subcollection, id), {
      ...safeUpdates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrgRecord(
  orgId: string,
  subcollection: OrgSubcollection,
  id: string,
): Promise<void> {
  assertSafeId(orgId, 'organization');
  assertSafeId(id, 'record');
  enforceRateLimit(`firestore:write:${orgId}`, 30, 10_000);

  const path = `organizations/${orgId}/${subcollection}/${id}`;
  try {
    await deleteDoc(doc(db, 'organizations', orgId, subcollection, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addOrgMember(
  orgId: string,
  member: Omit<OrganizationMember, 'joinedAt'>,
): Promise<void> {
  assertSafeId(orgId, 'organization');
  assertSafeId(member.uid, 'member');
  enforceRateLimit(`firestore:write:${orgId}`, 20, 60_000);

  const path = `organizations/${orgId}/members/${member.uid}`;
  try {
    await setDoc(doc(db, 'organizations', orgId, 'members', member.uid), {
      uid: member.uid,
      email: member.email.trim().slice(0, 254),
      displayName: member.displayName.trim().slice(0, 120),
      orgRole: member.orgRole,
      department: member.department.trim().slice(0, 80),
      status: member.status,
      joinedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrgMemberRole(
  orgId: string,
  memberUid: string,
  previousRole: OrganizationMember['orgRole'],
  nextRole: OrganizationMember['orgRole'],
  actor: { uid: string; email: string },
  memberEmail: string,
): Promise<void> {
  assertSafeId(orgId, 'organization');
  assertSafeId(memberUid, 'member');
  assertSafeId(actor.uid, 'actor');
  enforceRateLimit(`firestore:write:${orgId}`, 20, 60_000);

  const path = `organizations/${orgId}/members/${memberUid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'organizations', orgId, 'members', memberUid), {
      orgRole: nextRole,
    });
    const logId = generateSecureId('log');
    batch.set(doc(db, 'organizations', orgId, 'auditLogs', logId), {
      id: logId,
      orgId,
      actorUid: actor.uid,
      actorEmail: actor.email.slice(0, 254),
      action: 'permission.role_updated',
      module: 'AccessControl',
      summary: `Changed ${memberEmail} role from ${previousRole} to ${nextRole}.`.slice(0, 300),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setActiveOrganization(uid: string, orgId: string): Promise<void> {
  assertSafeId(uid, 'user');
  assertSafeId(orgId, 'organization');
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeOrgId: orgId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSuperAdminSummary(): Promise<{
  users: UserProfile[];
  organizations: Organization[];
}> {
  try {
    const [usersSnap, orgsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'organizations'), limit(100))),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfile),
      organizations: orgsSnap.docs.map((d) => d.data() as Organization),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-summary');
  }
}
