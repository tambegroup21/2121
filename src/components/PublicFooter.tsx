import type { MouseEvent } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { PublicRoute } from './TopBar';

interface PublicFooterProps {
  onNavigate: (route: PublicRoute) => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export function PublicFooter({ onNavigate, darkMode, onToggleDarkMode }: PublicFooterProps) {
  const handleLink = (route: PublicRoute, e: MouseEvent<HTMLAnchorElement>) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(route);
    }
  };

  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 glass-subtle mt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-1.5">
          <p className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Tambe OS <span className="font-normal text-sm text-slate-500 dark:text-slate-400">(TambeOS)</span>
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md">
            Official website of Tambe OS (TambeOS) — a universal business operating system simplifying workflows, CRM, projects, GST invoicing, inventory, and team tools · https://tambeos.netlify.app/
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
          <a href="/" onClick={(e) => handleLink('landing', e)} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">
            Platform
          </a>
          <a href="/industries" onClick={(e) => handleLink('industries', e)} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">
            Industries
          </a>
          <a href="/pricing" onClick={(e) => handleLink('pricing', e)} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">
            Pricing
          </a>
          <a href="/lab" onClick={(e) => handleLink('lab', e)} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">
            Innovation Lab
          </a>
          <a href="/support" onClick={(e) => handleLink('support', e)} className="hover:text-slate-950 dark:hover:text-white cursor-pointer os-interactive-btn">
            Support &amp; Security
          </a>
          <a href="/sitemap.xml" className="hover:text-slate-950 dark:hover:text-white">
            Sitemap
          </a>
          <a href="/robots.txt" className="hover:text-slate-950 dark:hover:text-white">
            Robots
          </a>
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
        </nav>
      </div>
    </footer>
  );
}
