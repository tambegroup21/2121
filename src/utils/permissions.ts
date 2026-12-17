import type { OrganizationMember } from '../types/tambeos';

export type OrgRole = OrganizationMember['orgRole'];

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'export'
  | 'manage'
  | 'configure';

export type PermissionResource =
  | 'customers'
  | 'tasks'
  | 'invoices'
  | 'inventory'
  | 'appointments'
  | 'workflows'
  | 'tickets'
  | 'team'
  | 'billing'
  | 'settings'
  | 'auditLogs';

const ROLE_PERMISSION_MATRIX: Record<OrgRole, Record<PermissionResource, PermissionAction[]>> = {
  owner: {
    customers: ['view', 'create', 'edit', 'delete', 'export'],
    tasks: ['view', 'create', 'edit', 'delete', 'export'],
    invoices: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    inventory: ['view', 'create', 'edit', 'delete', 'export'],
    appointments: ['view', 'create', 'edit', 'delete', 'export'],
    workflows: ['view', 'create', 'edit', 'delete', 'configure'],
    tickets: ['view', 'create', 'edit', 'delete'],
    team: ['view', 'create', 'edit', 'delete', 'manage'],
    billing: ['view', 'configure', 'manage'],
    settings: ['view', 'edit', 'configure', 'export'],
    auditLogs: ['view', 'export'],
  },
  manager: {
    customers: ['view', 'create', 'edit', 'delete', 'export'],
    tasks: ['view', 'create', 'edit', 'delete', 'export'],
    invoices: ['view', 'create', 'edit', 'approve', 'export'],
    inventory: ['view', 'create', 'edit', 'delete', 'export'],
    appointments: ['view', 'create', 'edit', 'delete', 'export'],
    workflows: ['view', 'create', 'edit', 'configure'],
    tickets: ['view', 'create', 'edit', 'delete'],
    team: ['view', 'create', 'edit'],
    billing: ['view'],
    settings: ['view', 'edit', 'export'],
    auditLogs: ['view', 'export'],
  },
  staff: {
    customers: ['view', 'create', 'edit'],
    tasks: ['view', 'create', 'edit'],
    invoices: ['view', 'create', 'edit'],
    inventory: ['view', 'create', 'edit'],
    appointments: ['view', 'create', 'edit'],
    workflows: ['view'],
    tickets: ['view', 'create', 'edit'],
    team: ['view'],
    billing: [],
    settings: ['view'],
    auditLogs: ['view'],
  },
  viewer: {
    customers: ['view'],
    tasks: ['view'],
    invoices: ['view'],
    inventory: ['view'],
    appointments: ['view'],
    workflows: ['view'],
    tickets: ['view'],
    team: ['view'],
    billing: [],
    settings: ['view'],
    auditLogs: ['view'],
  },
};

export function hasPermission(
  role: OrgRole | null | undefined,
  resource: PermissionResource,
  action: PermissionAction,
): boolean {
  if (!role) return false;
  const allowed = ROLE_PERMISSION_MATRIX[role]?.[resource];
  return Boolean(allowed && allowed.includes(action));
}

export function getEffectiveOrgRole(params: {
  uid: string | null | undefined;
  ownerId: string;
  members: OrganizationMember[];
  isPreviewMode: boolean;
}): OrgRole | null {
  if (params.isPreviewMode) return 'owner';
  if (!params.uid) return null;
  if (params.uid === params.ownerId) return 'owner';
  const found = params.members.find((m) => m.uid === params.uid && m.status === 'active');
  return found ? found.orgRole : null;
}

export function listRoleCapabilities(role: OrgRole): { resource: PermissionResource; actions: PermissionAction[] }[] {
  const matrix = ROLE_PERMISSION_MATRIX[role];
  return (Object.keys(matrix) as PermissionResource[]).map((resource) => ({
    resource,
    actions: matrix[resource],
  }));
}
