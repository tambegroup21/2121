import { useState, type MouseEvent } from 'react';
import { ArrowRight, Layers, Lock, Moon, Play, Sun, Workflow } from 'lucide-react';
import type { PublicRoute } from './TopBar';

interface LandingPageProps {
  onNavigate: (route: PublicRoute) => void;
  onLaunchPreview: (industryId?: string) => void;
  announcement?: string;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

function ImageWithFallback({
  src,
  alt,
  title,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-600 dark:text-slate-300 p-6 ${className ?? ''}`}
      >
        <Layers className="w-8 h-8 mb-2 text-blue-700 dark:text-blue-400" aria-hidden="true" />
        <span className="text-sm font-medium text-center">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({ onNavigate, onLaunchPreview, announcement, darkMode, onToggleDarkMode }: LandingPageProps) {
  return (
    <main className="overflow-x-hidden">
      {announcement && (
        <div className="bg-slate-900 text-slate-100 dark:bg-blue-950/90 text-xs sm:text-sm py-2.5 px-4 text-center border-b border-slate-800">
          <span>{announcement}</span>
        </div>
      )}

      {/* Hero Section: Balanced 2-Column Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 tracking-wide">
              India-First Global Platform · Built for Real Operations
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.08] text-slate-950 dark:text-white [text-wrap:balance]">
              One Platform. Every Business. Infinite Possibilities.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              TambeOS unifies CRM, projects, GST-ready invoicing, inventory, appointments, team workflows, and portable data exports into one calm, adaptive business operating system—starting at ₹0.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="/auth"
                rel="nofollow"
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                    e.preventDefault();
                    onNavigate('auth');
                  }
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 shadow-sm cursor-pointer os-interactive-btn"
              >
                <span>Create Free Workspace</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => onLaunchPreview('salon-beauty')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl glass-surface text-slate-900 dark:text-slate-100 text-sm font-semibold hover:bg-white/90 dark:hover:bg-slate-800/90 cursor-pointer os-interactive-btn"
              >
                <Play className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>Explore Interactive Preview</span>
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Free tier ₹0 forever</span>
              <span aria-hidden="true">·</span>
              <span>30-day trial with zero auto-charge</span>
              <span aria-hidden="true">·</span>
              <span>40+ industry blueprints</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] lg:min-h-[440px] rounded-2xl overflow-hidden glass-elevated">
              <ImageWithFallback
                src="/src/assets/images/hero_tambeos_workspace_1797421948543.jpg"
                alt="Sunlit TambeOS Bengaluru operations workspace with clean desk hardware and frosted architectural partitions"
                title="TambeOS Universal Business Workspace"
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Key Operational Foundations Row Below Hero Split */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Entry Pricing</p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-950 dark:text-white tabular-nums">
              ₹0 – ₹799/mo
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Accessible for students, shops & teams
            </p>
          </div>
          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Industry Coverage</p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-950 dark:text-white tabular-nums">
              43+ Verticals
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Salons, clinics, agencies, retail & factories
            </p>
          </div>
          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Tenant Isolation</p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-950 dark:text-white tabular-nums">
              Rule-Enforced
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Per-organization database access boundaries
            </p>
          </div>
          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Data Portability</p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-950 dark:text-white tabular-nums">
              JSON & CSV
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Export authorized records anytime
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
            Engineered as one modular system, never scattered spreadsheets
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300 text-base leading-relaxed">
            Activate only the business modules your organization needs today, and connect them through deterministic cross-module rules as you grow.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass-surface rounded-2xl p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                01. Adaptive Workspace & Industry Switchboard
              </p>
              <h3 className="font-display text-xl font-semibold text-slate-950 dark:text-white">
                Software that speaks your business language from minute one
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                A salon sees Clients, Bookings, and Stylist Commissions. A clinic sees Patients, Consultations, and Compliance Notes. A digital agency sees Retainers, Milestones, and Invoices—all backed by one unified relational data model.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="/industries"
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                    e.preventDefault();
                    onNavigate('industries');
                  }
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <span>Browse all 43+ industry blueprints</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-7 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                02. Personal-to-Business Transition
              </p>
              <h3 className="font-display text-xl font-semibold text-slate-950 dark:text-white">
                Start solo. Spin up a company without losing history.
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Keep your free personal tasks and notes intact while creating an isolated business organization with team roles, GST billing, and inventory.
              </p>
            </div>
            <div className="pt-2 text-xs text-slate-500 dark:text-slate-400">
              Non-destructive workspace isolation
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-7 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <Workflow className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold">03. Cross-Module Automation</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Connect Appointments to Finance, Inventory thresholds to Tasks, and Tickets to Engineering queues without external glue code.
            </p>
          </div>

          <div className="lg:col-span-2 glass-surface rounded-2xl p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                <Lock className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold">04. Verified Tenant Isolation & Audit Trail</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Every customer, invoice, and document is scoped to its organization ID and enforced by server-side database security rules plus append-only operational audit logs.
              </p>
            </div>
            <a
              href="/support"
              onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onNavigate('support');
                }
              }}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read Security Overview
            </a>
          </div>
        </div>
      </section>

      {/* Industry Proof Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              Real templates built for everyday operators
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300 text-sm sm:text-base">
              Preview an interactive industry workspace immediately—no credit card required.
            </p>
          </div>
          <a
            href="/industries"
            onClick={(e: MouseEvent<HTMLAnchorElement>) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                onNavigate('industries');
              }
            }}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all industries
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <article className="glass-surface rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <ImageWithFallback
                src="/src/assets/images/industry_salon_studio_1797421948979.jpg"
                alt="Minimalist luxury salon reception with travertine stone counter and arched mirrors"
                title="Salon & Beauty Studio Blueprint"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Salon & Beauty · Bookings + Inventory + GST Billing
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
                  Salon, Spa & Wellness Studios
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Track chair appointments, repeat client preferences, retail serum stock levels, and instant counter invoices in ₹ INR.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchPreview('salon-beauty')}
                className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Preview Salon Workspace</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          <article className="glass-surface rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <ImageWithFallback
                src="/src/assets/images/industry_clinic_modern_1797421948458.jpg"
                alt="Modern healthcare clinic reception with frosted glass walls and pale oak millwork"
                title="Healthcare & Clinic Blueprint"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Healthcare & Clinics · Consultations + Compliance Guidance
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
                  Clinics, Dental & Outpatient Practices
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Organize patient consultations, treatment quotations, consumable stock alerts, and mandatory regulatory privacy checklists.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchPreview('healthcare-clinic')}
                className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Preview Clinic Workspace</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 glass-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-slate-950 dark:text-white">TambeOS</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              One Platform. Every Business. Infinite Possibilities. · https://tambeos.netlify.app/
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
            <a href="/pricing" onClick={(e: MouseEvent<HTMLAnchorElement>) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) { e.preventDefault(); onNavigate('pricing'); } }} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">Pricing</a>
            <a href="/industries" onClick={(e: MouseEvent<HTMLAnchorElement>) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) { e.preventDefault(); onNavigate('industries'); } }} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">Industries</a>
            <a href="/lab" onClick={(e: MouseEvent<HTMLAnchorElement>) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) { e.preventDefault(); onNavigate('lab'); } }} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">Innovation Lab</a>
            <a href="/support" onClick={(e: MouseEvent<HTMLAnchorElement>) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) { e.preventDefault(); onNavigate('support'); } }} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">Support & Legal</a>
            <a href="/sitemap.xml" className="hover:text-slate-950 dark:hover:text-white">Sitemap</a>
            <a href="/robots.txt" className="hover:text-slate-950 dark:hover:text-white">Robots</a>
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-surface text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer os-interactive-btn"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{darkMode ? 'Light' : 'Dark'}</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </main>
  );
}
