import { useState, type MouseEvent } from 'react';
import { Menu, X } from 'lucide-react';

export type PublicRoute = 'landing' | 'industries' | 'pricing' | 'lab' | 'support' | 'auth' | 'workspace';

const ROUTE_HREF: Record<PublicRoute, string> = {
  landing: '/',
  industries: '/industries',
  pricing: '/pricing',
  lab: '/lab',
  support: '/support',
  auth: '/auth',
  workspace: '/app',
};

interface TopBarProps {
  currentRoute: PublicRoute | 'not-found';
  onNavigate: (route: PublicRoute) => void;
  isAuthenticated: boolean;
}

export function TopBar({ currentRoute, onNavigate, isAuthenticated }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: PublicRoute; label: string }[] = [
    { id: 'landing', label: 'Platform' },
    { id: 'industries', label: 'Industries' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'lab', label: 'Innovation Lab' },
    { id: 'support', label: 'Support' },
  ];

  const handleSelect = (id: PublicRoute, e?: MouseEvent<HTMLAnchorElement>) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) {
      return;
    }
    e?.preventDefault();
    setMobileOpen(false);
    onNavigate(id);
  };

  const primaryCtaRoute: PublicRoute = isAuthenticated ? 'workspace' : 'auth';

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 pt-2.5 sm:pt-3 pointer-events-none">
      <div className="pointer-events-auto max-w-7xl mx-auto glass-elevated rounded-2xl px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleSelect('landing', e)}
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
        >
          TambeOS
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const active = currentRoute === item.id;
            return (
              <a
                key={item.id}
                href={ROUTE_HREF[item.id]}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => handleSelect(item.id, e)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                  active
                    ? 'border-blue-700 text-slate-950 dark:text-white dark:border-blue-400'
                    : 'border-transparent text-slate-600 hover:text-slate-950 hover:border-slate-300 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={ROUTE_HREF[primaryCtaRoute]}
            rel="nofollow"
            onClick={(e) => handleSelect(primaryCtaRoute, e)}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer os-interactive-btn"
          >
            {isAuthenticated ? 'Open Workspace' : 'Start Free'}
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 cursor-pointer os-interactive-btn"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto md:hidden mt-2 max-w-7xl mx-auto rounded-2xl glass-elevated px-4 py-4 space-y-1 os-dialog-enter">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={ROUTE_HREF[item.id]}
              aria-current={currentRoute === item.id ? 'page' : undefined}
              onClick={(e) => handleSelect(item.id, e)}
              className={`block w-full text-left px-3 py-3 rounded-xl text-sm font-medium cursor-pointer os-interactive-btn ${
                currentRoute === item.id
                  ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
              }`}
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2">
            <a
              href={ROUTE_HREF[primaryCtaRoute]}
              rel="nofollow"
              onClick={(e) => handleSelect(primaryCtaRoute, e)}
              className="block text-center w-full py-3 px-4 rounded-xl bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 cursor-pointer os-interactive-btn"
            >
              {isAuthenticated ? 'Open Workspace' : 'Start Free'}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
