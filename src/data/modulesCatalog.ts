export interface BusinessModuleMeta {
  id: string;
  name: string;
  category: 'Growth' | 'Operations' | 'Finance' | 'People' | 'Platform';
  summary: string;
  dependencies: string[];
  minPlan: 'free' | 'basic' | 'starter' | 'professional' | 'enterprise';
}

export const BUSINESS_MODULES: BusinessModuleMeta[] = [
  { id: 'crm', name: 'CRM & Leads', category: 'Growth', summary: 'Customer directory, sales pipeline stages, and lifetime value tracking.', dependencies: [], minPlan: 'free' },
  { id: 'projects', name: 'Projects & Tasks', category: 'Operations', summary: 'Milestones, priority queues, assignees, and delivery statuses.', dependencies: [], minPlan: 'free' },
  { id: 'finance', name: 'Finance & Invoicing', category: 'Finance', summary: 'Invoices, quotations, expenses, and multi-currency revenue ledger.', dependencies: ['crm'], minPlan: 'basic' },
  { id: 'inventory', name: 'Inventory & Suppliers', category: 'Operations', summary: 'SKU stock tracking, warehouse levels, and reorder alerts.', dependencies: [], minPlan: 'starter' },
  { id: 'appointments', name: 'Appointments & Booking', category: 'Operations', summary: 'Client bookings, service slots, and staff scheduling.', dependencies: ['crm'], minPlan: 'basic' },
  { id: 'hr', name: 'HR, Attendance & Shifts', category: 'People', summary: 'Team directory, role assignments, leave, and shift allocation.', dependencies: [], minPlan: 'starter' },
  { id: 'tickets', name: 'Support Tickets', category: 'Growth', summary: 'Structured customer and internal support issue resolution.', dependencies: ['crm'], minPlan: 'basic' },
  { id: 'workflows', name: 'Workflow Automation', category: 'Platform', summary: 'Cross-module trigger and action rules with execution counts.', dependencies: ['crm', 'projects'], minPlan: 'starter' },
  { id: 'documents', name: 'Documents & Contracts', category: 'Operations', summary: 'Centralized business files, agreements, and retention logs.', dependencies: [], minPlan: 'basic' },
  { id: 'analytics', name: 'Analytics & Reporting', category: 'Platform', summary: 'Business health metrics, cashflow, and operational velocity.', dependencies: ['finance'], minPlan: 'basic' },
  { id: 'approvals', name: 'Approvals & Governance', category: 'Platform', summary: 'Purchase and policy sign-off gates before execution.', dependencies: ['hr'], minPlan: 'professional' },
  { id: 'contracts', name: 'Contracts & Assets', category: 'Finance', summary: 'Renewal dates, service contracts, and physical asset registers.', dependencies: ['crm'], minPlan: 'professional' },
];

export const SEED_PREVIEW_DATA = {
  customers: [
    { id: 'cust_demo_1', name: 'Ananya Deshmukh', email: 'ananya@kaveridesign.in', phone: '+91 98201 44120', company: 'Kaveri Botanicals', stage: 'active' as const, value: 48500, notes: 'Quarterly retainer account, prefers GST invoice on 1st.' },
    { id: 'cust_demo_2', name: 'Rohan Kulkarni', email: 'rohan@malabarcraft.co', phone: '+91 97652 11890', company: 'Malabar Craft Roasters', stage: 'qualified' as const, value: 24000, notes: 'Evaluating multi-location inventory setup.' },
    { id: 'cust_demo_3', name: 'Dr. Meera Nair', email: 'meera@sunrisecare.in', phone: '+91 98450 77310', company: 'Sunrise Dental Studio', stage: 'retained' as const, value: 62000, notes: 'Active 12-month care plan workflow.' },
  ],
  tasks: [
    { id: 'task_demo_1', project: 'Q4 Launch Rollout', title: 'Finalize GST billing ledger & invoice numbering', assignee: 'Atharv Tambe', priority: 'high' as const, status: 'in_progress' as const, dueDate: '2026-12-20' },
    { id: 'task_demo_2', project: 'Supplier Onboarding', title: 'Verify distributor reorder thresholds for top 15 SKUs', assignee: 'Priya Menon', priority: 'medium' as const, status: 'todo' as const, dueDate: '2026-12-22' },
    { id: 'task_demo_3', project: 'Client Retention', title: 'Prepare December service review deck', assignee: 'Kabir Shah', priority: 'low' as const, status: 'done' as const, dueDate: '2026-12-15' },
  ],
  invoices: [
    { id: 'inv_demo_1', reference: 'INV-2026-104', kind: 'invoice' as const, counterparty: 'Kaveri Botanicals', amount: 48500, currency: 'INR' as const, status: 'paid' as const, dueDate: '2026-12-10' },
    { id: 'inv_demo_2', reference: 'QT-2026-089', kind: 'quotation' as const, counterparty: 'Malabar Craft Roasters', amount: 24000, currency: 'INR' as const, status: 'sent' as const, dueDate: '2026-12-28' },
    { id: 'inv_demo_3', reference: 'EXP-2026-031', kind: 'expense' as const, counterparty: 'Bengaluru Cloud & Ops', amount: 4200, currency: 'INR' as const, status: 'paid' as const, dueDate: '2026-12-05' },
  ],
  inventory: [
    { id: 'item_demo_1', sku: 'TB-KIT-01', name: 'Botanical Repair Serum 250ml', category: 'Retail Care', supplier: 'Veda Formulations', stock: 42, reorderLevel: 15, unitPrice: 1250 },
    { id: 'item_demo_2', sku: 'TB-SUP-08', name: 'Sterile Packaging Pouches (Box/100)', category: 'Consumables', supplier: 'MedPack India', stock: 9, reorderLevel: 12, unitPrice: 680 },
  ],
  appointments: [
    { id: 'appt_demo_1', clientName: 'Ananya Deshmukh', serviceName: 'Quarterly Operational Review', staffName: 'Atharv Tambe', scheduledAt: '2026-12-17 11:00', durationMins: 45, status: 'scheduled' as const },
    { id: 'appt_demo_2', clientName: 'Rohan Kulkarni', serviceName: 'Inventory Blueprint Walkthrough', staffName: 'Priya Menon', scheduledAt: '2026-12-17 15:30', durationMins: 30, status: 'scheduled' as const },
  ],
  tickets: [
    { id: 'tkt_demo_1', subject: 'Enable multi-currency INR + USD invoice templates', category: 'Billing Setup', priority: 'medium' as const, status: 'in_progress' as const, requesterEmail: 'ananya@kaveridesign.in' },
  ],
};
