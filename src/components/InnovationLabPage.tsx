import { useState } from 'react';
import { ArrowRight, CheckCircle2, Globe, Network, Shield, Sliders } from 'lucide-react';
import type { PublicRoute } from './TopBar';

interface InnovationConcept {
  id: string;
  name: string;
  problem: string;
  journey: string;
  architecture: string;
  cost: string;
  security: string;
  limitations: string;
  status: 'Implemented' | 'Interactive Prototype';
}

const LAB_CONCEPTS: InnovationConcept[] = [
  {
    id: 'command-center',
    name: '01. Universal Business Command Center',
    problem: 'Small business owners switch between 6–8 disconnected tools for leads, tasks, bills, and stock.',
    journey: 'Sign in -> Adaptive Dashboard aggregates cashflow, open tasks, low-stock alerts, and upcoming bookings in one viewport.',
    architecture: 'Unified tenant-scoped read layer querying bounded subcollections per organization.',
    cost: 'Low read cost via bounded queries (limit 100) and client-side memoized aggregations.',
    security: 'Protected by organization membership rules; employees only see authorized modules.',
    limitations: 'Cross-branch consolidated rollups require Enterprise multi-org aggregation.',
    status: 'Implemented',
  },
  {
    id: 'workspace-blueprint',
    name: '02. Workspace Blueprint',
    problem: 'Blank SaaS workspaces overwhelm beginners who do not know which modules or workflows to set up.',
    journey: 'Select industry -> TambeOS pre-configures domain terminology, starter modules, and an initial automation rule.',
    architecture: 'Declarative industry catalog (`industries.ts`) applied atomically during onboarding batch write.',
    cost: 'Zero external compute cost; deterministic template provisioning.',
    security: 'Compliance warnings trigger automatically for healthcare, finance, and legal industries.',
    limitations: 'Templates provide starting structure; statutory tax filings still require local accountant review.',
    status: 'Implemented',
  },
  {
    id: 'relationship-graph',
    name: '03. Business Relationship Graph',
    problem: 'Tabular lists hide how a single client connects to projects, invoices, stock items, and bookings.',
    journey: 'Select a tenant workspace -> Interactive SVG graph maps Customers -> Tasks -> Invoices -> Suppliers.',
    architecture: 'Pure client-side SVG topology computed from already-loaded authorized tenant collections.',
    cost: 'Zero extra database reads; renders strictly from active workspace memory.',
    security: 'Never renders cross-tenant edges; constrained strictly to current `orgId` records.',
    limitations: 'Optimized for up to 40 active nodes per graph view to preserve readability.',
    status: 'Interactive Prototype',
  },
  {
    id: 'operational-timeline',
    name: '04. Operational Timeline',
    problem: 'Founders lack a chronological record of who created an invoice, changed a task, or updated settings.',
    journey: 'Every create/update writes an immutable audit log entry surfaced in chronological order.',
    architecture: 'Append-only `/organizations/{orgId}/auditLogs` subcollection.',
    cost: '1 extra write inside atomic batch commit per mutation.',
    security: 'Firestore rules strictly deny `update` and `delete` on `auditLogs`.',
    limitations: 'Long-term cold archival exports rely on manual JSON portability downloads.',
    status: 'Implemented',
  },
  {
    id: 'cross-module-rules',
    name: '05. Cross-Module Rules',
    problem: 'Repetitive manual handoffs (e.g., completed appointment -> draft invoice) cause missed billing.',
    journey: 'Activate or create Trigger Module -> Action Module rules and test runs directly in Workflows.',
    architecture: 'Declarative rule documents in `/organizations/{orgId}/workflows` evaluated synchronously on actions.',
    cost: 'Minimal document storage; zero background polling workers needed for interactive triggers.',
    security: 'Scoped strictly inside one organization; cannot trigger external unverified webhooks without Enterprise review.',
    limitations: 'Scheduled cron triggers require server-side Cloud Scheduler integration in future phases.',
    status: 'Implemented',
  },
  {
    id: 'modular-marketplace',
    name: '06. Modular Workspace Marketplace',
    problem: 'Forcing every business to look at Warehouse or HR tabs clutters solo freelancers.',
    journey: 'Toggle modules on/off inside Workspace Settings without losing historical records.',
    architecture: '`activeModules` array stored on organization document; UI navigation dynamically reflects active list.',
    cost: 'Single document field update.',
    security: 'Restricted to organization owner or Super Admin.',
    limitations: 'Module dependencies (e.g., Finance linking CRM counterparties) remain documented in catalog.',
    status: 'Implemented',
  },
  {
    id: 'data-portability',
    name: '07. Data Portability Layer',
    problem: 'Businesses fear vendor lock-in when adopting an affordable SaaS platform.',
    journey: 'Click Export JSON Bundle or Export CSV inside Settings -> Immediate local download of all authorized records.',
    architecture: 'Versioned `tambeos-portability-v1` schema serializer (`buildJsonExportBundle` & RFC-4180 `buildCsvExport`).',
    cost: 'Zero server egress surcharge; generated cleanly in browser memory.',
    security: 'Only exports records the authenticated member is already authorized to read.',
    limitations: 'Bulk CSV re-import mapper is planned as an administrative migration utility.',
    status: 'Implemented',
  },
  {
    id: 'dashboard-builder',
    name: '08. Universal Dashboard Builder',
    problem: 'Different roles prioritize different metrics—cashflow vs. pending tasks vs. appointments.',
    journey: 'Toggle visible KPI & operational panels in the builder below or inside the Workspace Dashboard.',
    architecture: 'Composable widget registry persisted per workspace preference.',
    cost: 'Client-side layout composition with zero extra backend queries.',
    security: 'Respects module activation and role visibility.',
    limitations: 'Custom SQL/BI pivot queries are scoped to future Enterprise analytics.',
    status: 'Interactive Prototype',
  },
  {
    id: 'continuity-mode',
    name: '09. Business Continuity Mode',
    problem: 'Teams need transparent backup readiness, trial-expiry protection, and offline resilience.',
    journey: 'Trial expiry preserves all data on Free; JSON snapshots verify portable restore readiness.',
    architecture: 'Firestore offline persistence readiness + non-destructive plan downgrade policy.',
    cost: 'Built into core architecture with no extra add-on fee.',
    security: 'Zero silent deletion; account and organization deletion require explicit confirmation.',
    limitations: 'Multi-region automated failover SLAs apply only once dedicated production monitoring is provisioned.',
    status: 'Implemented',
  },
  {
    id: 'global-workspace',
    name: '10. Global Workspace',
    problem: 'Indian businesses serving international clients need INR, USD, EUR, AED, and timezone clarity.',
    journey: 'Select country, currency (`INR`–`SGD`), and timezone per organization.',
    architecture: 'Organization-level `currency`, `country`, and `timezone` attributes powering `Intl.NumberFormat`.',
    cost: 'Zero external FX API dependency for display catalogs.',
    security: 'Validated against explicit currency allowlists in database rules.',
    limitations: 'Real-time spot FX settlement rates depend on your connected payment processor.',
    status: 'Implemented',
  },
];

interface InnovationLabPageProps {
  onNavigate: (route: PublicRoute) => void;
  onLaunchPreview: (industryId?: string) => void;
}

export function InnovationLabPage({ onNavigate, onLaunchPreview }: InnovationLabPageProps) {
  const [selectedId, setSelectedId] = useState<string>(LAB_CONCEPTS[0].id);
  const [widgets, setWidgets] = useState({
    cashflow: true,
    pipeline: true,
    inventoryAlerts: true,
    timeline: true,
  });

  const selected = LAB_CONCEPTS.find((c) => c.id === selectedId) ?? LAB_CONCEPTS[0];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-12">
      <div className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Tambe OS (TambeOS) Innovation Lab · Feasibility, Architecture &amp; Live Prototypes
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
          Practical systems engineering beyond standard dashboards
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Every Tambe OS (TambeOS) Innovation Lab concept is evaluated honestly for user problem, technical architecture, operating cost, security boundaries, and current limitations.
        </p>
      </div>

      {/* Interactive Relationship Graph & Dashboard Builder Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 glass-elevated rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                Business Relationship Graph (Live Topology Model)
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Scoped per orgId</span>
          </div>

          <div className="rounded-xl bg-slate-950 text-slate-100 p-4 overflow-x-auto">
            <svg viewBox="0 0 640 240" className="w-full h-52 min-w-[480px]" role="img" aria-label="Business Relationship Graph connecting Customer, Project, Invoice, Inventory, and Staff">
              <line x1="110" y1="120" x2="260" y2="60" stroke="#3B82F6" strokeWidth="2" strokeOpacity="0.65" />
              <line x1="110" y1="120" x2="260" y2="180" stroke="#10B981" strokeWidth="2" strokeOpacity="0.65" />
              <line x1="260" y1="60" x2="430" y2="60" stroke="#64748B" strokeWidth="2" strokeOpacity="0.65" />
              <line x1="260" y1="180" x2="430" y2="180" stroke="#F59E0B" strokeWidth="2" strokeOpacity="0.65" />
              <line x1="430" y1="60" x2="550" y2="120" stroke="#3B82F6" strokeWidth="2" strokeOpacity="0.65" />
              <line x1="430" y1="180" x2="550" y2="120" stroke="#10B981" strokeWidth="2" strokeOpacity="0.65" />

              {[
                { x: 110, y: 120, label: 'Customer', sub: 'Kaveri Botanicals', color: '#1D4ED8' },
                { x: 260, y: 60, label: 'Project', sub: 'Q4 Launch', color: '#0F172A' },
                { x: 260, y: 180, label: 'Invoice', sub: '₹48,500 Paid', color: '#065F46' },
                { x: 430, y: 60, label: 'Team Member', sub: 'Atharv Tambe', color: '#1E293B' },
                { x: 430, y: 180, label: 'Inventory', sub: 'TB-KIT-01 (42)', color: '#92400E' },
                { x: 550, y: 120, label: 'Audit Trail', sub: 'Verified Log', color: '#334155' },
              ].map((node) => (
                <g key={node.label} transform={`translate(${node.x - 62}, ${node.y - 26})`}>
                  <rect width="124" height="52" rx="10" fill={node.color} stroke="#475569" strokeWidth="1" />
                  <text x="62" y="22" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="600">
                    {node.label}
                  </text>
                  <text x="62" y="38" textAnchor="middle" fill="#CBD5E1" fontSize="10">
                    {node.sub}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>

        <section className="lg:col-span-5 glass-surface rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                Universal Dashboard Builder
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Toggle operational panels below to preview role-specific dashboard composition without writing code.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['cashflow', 'Cashflow Ledger'],
                  ['pipeline', 'Client Pipeline'],
                  ['inventoryAlerts', 'Stock Thresholds'],
                  ['timeline', 'Audit Timeline'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setWidgets((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={`px-3 py-2.5 rounded-lg text-xs font-medium text-left border transition-colors cursor-pointer ${
                    widgets[key]
                      ? 'bg-blue-50 border-blue-300 text-blue-900 dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  {widgets[key] ? 'Visible · ' : 'Hidden · '}
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              {widgets.cashflow && (
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs">
                  <p className="text-slate-500">Collected Revenue</p>
                  <p className="font-mono font-semibold text-slate-950 dark:text-white tabular-nums">₹48,500</p>
                </div>
              )}
              {widgets.pipeline && (
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs">
                  <p className="text-slate-500">Active Pipeline</p>
                  <p className="font-mono font-semibold text-slate-950 dark:text-white tabular-nums">3 Accounts</p>
                </div>
              )}
              {widgets.inventoryAlerts && (
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs">
                  <p className="text-slate-500">Reorder Alerts</p>
                  <p className="font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">1 Low SKU</p>
                </div>
              )}
              {widgets.timeline && (
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs">
                  <p className="text-slate-500">Audit Events</p>
                  <p className="font-mono font-semibold text-slate-950 dark:text-white tabular-nums">Immutable</p>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunchPreview('digital-agency')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer os-interactive-btn"
          >
            <span>Test Live Inside Workspace</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* 10 Innovation Feasibility Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-2">
          {LAB_CONCEPTS.map((concept) => (
            <button
              key={concept.id}
              type="button"
              onClick={() => setSelectedId(concept.id)}
              className={`w-full text-left p-4 rounded-xl cursor-pointer os-interactive-btn ${
                selected.id === concept.id
                  ? 'glass-elevated ring-2 ring-blue-700 dark:ring-blue-500'
                  : 'glass-surface hover:bg-white dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-slate-950 dark:text-white">
                  {concept.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                  {concept.status}
                </span>
              </div>
            </button>
          ))}
        </div>

        <section key={selected.id} className="lg:col-span-7 glass-elevated rounded-2xl p-6 sm:p-8 space-y-5 os-view-enter">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              {selected.name}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {selected.status}
            </span>
          </div>

          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">User Problem</dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">{selected.problem}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">User Journey</dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">{selected.journey}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">Technical Architecture</dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">{selected.architecture}</dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-900/70">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" /> Cost Evaluation
                </dt>
                <dd className="mt-1 text-xs text-slate-700 dark:text-slate-300">{selected.cost}</dd>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-900/70">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" /> Security Boundary
                </dt>
                <dd className="mt-1 text-xs text-slate-700 dark:text-slate-300">{selected.security}</dd>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">Documented Limitations</dt>
              <dd className="mt-1 text-xs text-slate-600 dark:text-slate-300">{selected.limitations}</dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-wrap gap-3">
            <a
              href="/auth"
              rel="nofollow"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onNavigate('auth');
                }
              }}
              className="inline-block px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium cursor-pointer"
            >
              Sign In to Provision Workspace
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
