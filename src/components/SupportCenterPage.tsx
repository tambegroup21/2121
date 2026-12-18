import { BookOpen, DatabaseBackup, Lock, Scale } from 'lucide-react';
import type { PublicRoute } from './TopBar';

interface SupportCenterPageProps {
  onNavigate: (route: PublicRoute) => void;
}

export function SupportCenterPage({ onNavigate }: SupportCenterPageProps) {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Help Center · Security, Continuity & Compliance Documentation
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
          Built on verifiable engineering and clear customer rights
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Learn how Tambe OS (TambeOS) isolates tenant data, handles 30-day trials without surprise charges, and keeps your business records portable.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="glass-surface rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-950 dark:text-white">
            <Lock className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Tenant Isolation & Access Control</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every organization's customers, tasks, invoices, inventory, and audit logs are stored inside an isolated organization path enforced by database security rules—never merely hidden in frontend UI. One business cannot query another business's records.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Note: No software system is invulnerable; TambeOS enforces defense-in-depth, least privilege, and verified identity checks on all writes.
          </p>
        </section>

        <section className="glass-surface rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-950 dark:text-white">
            <DatabaseBackup className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Backups, Continuity & Data Portability</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Inside Workspace Settings, authorized owners can download a full JSON portability bundle (`tambeos-portability-v1`) or module-level CSV files at any time. Personal workspaces remain intact when you create separate business organizations.
          </p>
        </section>

        <section className="glass-surface rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-950 dark:text-white">
            <Scale className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Jurisdiction & Regulated Industry Notice</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Organizations in healthcare, dental, pharmacy, finance, insurance, or legal services should conduct qualified legal, privacy, and local data-residency reviews (such as India DPDP Act or sector-specific rules) before ingesting regulated live records.
          </p>
        </section>

        <section className="glass-surface rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-950 dark:text-white">
            <BookOpen className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Getting Started in 3 Minutes</h2>
          </div>
          <ol className="text-sm text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside">
            <li>Sign in with Google on the onboarding page.</li>
            <li>Choose Personal or Business workspace, country, and industry blueprint.</li>
            <li>Start managing customers, tasks, invoices, and workflows immediately.</li>
          </ol>
          <div className="pt-2">
            <a
              href="/auth"
              rel="nofollow"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onNavigate('auth');
                }
              }}
              className="inline-block px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 cursor-pointer"
            >
              Open Onboarding
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
