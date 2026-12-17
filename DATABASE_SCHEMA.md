# TambeOS — Database Schema & Data Lifecycle (`DATABASE_SCHEMA.md`)

**Active Runtime Engine**: Cloud Firestore Enterprise (`ai-studio-f4f57d5e-bc8c-45c4-9acd-9ca929e3c146`)
**Schema Source of Truth**: `/firebase-blueprint.json`

## 1. Entity Relationship Diagram (Logical Tenant Hierarchy)
```text
users/{uid} (PII Isolated, Owner/Admin only)
  └── owns / participates in ──▶ organizations/{orgId} (Tenant Root)
                                    ├── members/{memberId}       (uid -> orgRole, status)
                                    ├── customers/{customerId}   (CRM Leads/Clients/Patients)
                                    ├── tasks/{taskId}           (Projects & Deliverables)
                                    ├── invoices/{invoiceId}     (Invoices, Quotes, Expenses; paid = locked)
                                    ├── inventory/{itemId}       (SKUs, Stock, Suppliers)
                                    ├── appointments/{apptId}    (Bookings & Consultations)
                                    ├── workflows/{workflowId}   (Deterministic Trigger->Action Rules)
                                    ├── tickets/{ticketId}       (Support Tickets)
                                    └── auditLogs/{logId}        (Append-Only Audit Trail)

admins/{adminUid}               (Super Admin allowlist)
platformConfig/{configId}       (Public pricing overrides & announcement)
```

## 2. Collection & Field Specifications

### `users/{userId}`
- **Purpose**: Private user profile isolated per Firebase Auth UID.
- **Keys**: PK `userId` (`^[a-zA-Z0-9_-]+$`, max 128).
- **Columns**: `uid` (string, req), `email` (string 3..254, req), `displayName` (string 1..120, req), `country` (string 2..64, req), `role` (`"user"`, immutable), `activeOrgId` (string <=128, opt), `personalOrgId` (string <=128, opt), `onboardingCompleted` (bool, req), `mfaPreference` (bool, req), `createdAt` (server timestamp, immutable), `updatedAt` (server timestamp, req).
- **Classification**: Confidential PII (`get` limited to owner or Super Admin; `list` limited to Super Admin).

### `organizations/{orgId}`
- **Purpose**: Tenant root configuration for personal or business workspaces.
- **Columns**: `id` (string, req), `name` (string 1..120, req), `workspaceType` (`personal|business`), `industryId` (string 1..64), `country` (string 2..64), `currency` (`INR|USD|EUR|GBP|AED|SGD`), `timezone` (string 2..64), `businessSize` (`solo|micro|small|medium|enterprise`), `ownerId` (uid, immutable), `planId` (`free|basic|starter|professional|enterprise`), `billingCycle` (`monthly|annual`), `subscriptionStatus` (`free|trialing|active|canceled|past_due`), `trialStartedAt` (ISO string <=64, opt), `trialEndsAt` (ISO string <=64, opt), `trialConsentAccepted` (bool), `activeModules` (list <=40 strings), `createdAt`, `updatedAt`.
- **Indexes**: Single-field index on `ownerId` for `listUserOrganizations`.

### Organization Subcollections (`/organizations/{orgId}/*`)
- **`members/{memberId}`**: `uid`, `email`, `displayName`, `orgRole` (`owner|manager|staff|viewer`), `department`, `status` (`active|invited`), `joinedAt` (server timestamp).
- **`customers/{customerId}`**: `id`, `orgId`, `name`, `email`, `phone`, `company`, `stage` (`lead|qualified|active|retained`), `value` (number >=0), `notes` (<=1000), `createdBy`, `createdAt`, `updatedAt`.
- **`tasks/{taskId}`**: `id`, `orgId`, `project`, `title` (<=200), `assignee`, `priority` (`low|medium|high`), `status` (`todo|in_progress|review|done`), `dueDate`, `createdBy`, `createdAt`, `updatedAt`.
- **`invoices/{invoiceId}`**: `id`, `orgId`, `reference`, `kind` (`invoice|quotation|expense`), `counterparty`, `amount` (>=0), `currency`, `status` (`draft|sent|paid|overdue`), `dueDate`, `createdBy`, `createdAt`, `updatedAt`. *Terminal lock*: once `status == 'paid'`, client updates are denied by rules.
- **`inventory/{itemId}`**: `id`, `orgId`, `sku`, `name`, `category`, `supplier`, `stock` (>=0), `reorderLevel` (>=0), `unitPrice` (>=0), `createdBy`, `createdAt`, `updatedAt`.
- **`appointments/{apptId}`**: `id`, `orgId`, `clientName`, `serviceName`, `staffName`, `scheduledAt`, `durationMins` (5..1440), `status` (`scheduled|completed|cancelled`), `createdBy`, `createdAt`, `updatedAt`.
- **`workflows/{workflowId}`**: `id`, `orgId`, `name`, `triggerModule`, `triggerEvent`, `actionModule`, `actionDescription`, `enabled` (bool), `runsCount` (>=0), `createdBy`, `createdAt`, `updatedAt`.
- **`tickets/{ticketId}`**: `id`, `orgId`, `subject`, `category`, `priority`, `status` (`open|in_progress|resolved`), `requesterEmail`, `createdBy`, `createdAt`, `updatedAt`.
- **`auditLogs/{logId}`**: `id`, `orgId`, `actorUid`, `actorEmail`, `action`, `module`, `summary`, `createdAt`. *Immutable*: updates and deletes always denied (`allow update, delete: if false`).

## 3. Data Lifecycle & Retention Policies (Part 19.5)
- **Creation**: Bounded by strict blueprint field allowlists and server timestamps (`request.time`).
- **Portability Export**: Users can export all tenant records on demand as `tambeos-portability-v1` JSON or escaped CSV.
- **Deletion**: Deleting individual records requires `manager`/`owner` (or `owner` for invoices/workflows/tickets); audit logs are immutable and cannot be deleted from client SDKs. Soft-delete/restoration archive bins are scheduled in the upcoming Phase 2 backlog.
