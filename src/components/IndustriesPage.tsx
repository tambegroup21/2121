import { useMemo, useState } from 'react';
import { ArrowRight, Search, ShieldAlert } from 'lucide-react';
import { ALL_SUPPORTED_INDUSTRY_LABELS, INDUSTRY_ECOSYSTEM } from '../data/industries';
import { BUSINESS_MODULES } from '../data/modulesCatalog';

interface IndustriesPageProps {
  onLaunchBlueprint: (industryId: string) => void;
}

export function IndustriesPage({ onLaunchBlueprint }: IndustriesPageProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeId, setActiveId] = useState<string>(INDUSTRY_ECOSYSTEM[0].id);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(INDUSTRY_ECOSYSTEM.map((i) => i.category)))],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDUSTRY_ECOSYSTEM.filter((ind) => {
      const catMatch = selectedCategory === 'All' || ind.category === selectedCategory;
      const textMatch = !q || `${ind.name} ${ind.summary} ${ind.category}`.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [query, selectedCategory]);

  const activeBlueprint =
    INDUSTRY_ECOSYSTEM.find((i) => i.id === activeId) ?? filtered[0] ?? INDUSTRY_ECOSYSTEM[0];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-12">
      <div className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Industry Switchboard · {ALL_SUPPORTED_INDUSTRY_LABELS.length} Supported Business Verticals
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
          Industry-adapted dashboards, terminology, and module stacks
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Select your business type to inspect how Tambe OS (TambeOS) software tailors terminology, activates relevant modules, and configures cross-module workflows.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <label htmlFor="industry-search" className="sr-only">Search industries</label>
          <input
            id="industry-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter salon, clinic, retail, agency..."
            className="w-full pl-9 pr-3 py-2 rounded-xl glass-surface text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 os-input-control"
          />
        </div>
      </div>

      {/* Split Explorer: List on Left, Blueprint Inspector on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="glass-surface rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
              No industry blueprint matches "{query}". Try Custom Business Type or clear your search.
            </div>
          ) : (
            filtered.map((ind) => {
              const selected = ind.id === activeBlueprint.id;
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => setActiveId(ind.id)}
                  className={`w-full text-left rounded-xl p-4 cursor-pointer os-interactive-btn ${
                    selected
                      ? 'glass-elevated ring-2 ring-blue-700 dark:ring-blue-500'
                      : 'glass-surface hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ind.category}</p>
                  <p className="mt-0.5 font-display text-base font-semibold text-slate-950 dark:text-white">
                    {ind.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {ind.summary}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <section key={activeBlueprint.id} className="lg:col-span-7 glass-elevated rounded-2xl p-6 sm:p-8 space-y-6 os-view-enter">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{activeBlueprint.category}</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white">
                {activeBlueprint.name}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeBlueprint.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchBlueprint(activeBlueprint.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer os-interactive-btn"
            >
              <span>Launch Blueprint</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Adapted Terminology */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">CRM Directory Label</p>
              <p className="mt-1 font-semibold text-slate-950 dark:text-white">{activeBlueprint.customerTerm}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">Schedule Label</p>
              <p className="mt-1 font-semibold text-slate-950 dark:text-white">{activeBlueprint.appointmentTerm}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">Operations Label</p>
              <p className="mt-1 font-semibold text-slate-950 dark:text-white">{activeBlueprint.projectTerm}</p>
            </div>
          </div>

          {/* Recommended Modules */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Activated Modules ({activeBlueprint.defaultModules.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeBlueprint.defaultModules.map((modId) => {
                const mod = BUSINESS_MODULES.find((m) => m.id === modId);
                return (
                  <div
                    key={modId}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {mod?.name ?? modId}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {mod?.summary ?? 'Configured for this workflow'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Default Workflow */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Included Cross-Module Automation</p>
            <p className="text-sm font-semibold text-slate-950 dark:text-white">
              {activeBlueprint.sampleWorkflow.name}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              When <span className="font-medium">{activeBlueprint.sampleWorkflow.triggerModule}</span> ({activeBlueprint.sampleWorkflow.triggerEvent}) →{' '}
              <span className="font-medium">{activeBlueprint.sampleWorkflow.actionModule}</span>: {activeBlueprint.sampleWorkflow.actionDescription}
            </p>
          </div>

          {activeBlueprint.sensitiveComplianceNote && (
            <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                <p className="font-semibold">Regulated Industry Privacy Notice</p>
                <p className="mt-0.5">{activeBlueprint.sensitiveComplianceNote}</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Complete Verticals Index */}
      <section className="glass-surface rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          All Supported Industries & Templates
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed select-text">
          {ALL_SUPPORTED_INDUSTRY_LABELS.join(' · ')}
        </p>
      </section>
    </main>
  );
}
