import { ArrowLeft, Compass } from 'lucide-react';
import type { PublicRoute } from './TopBar';

interface NotFoundPageProps {
  onNavigate: (route: PublicRoute) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <main className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12">
      <div className="glass-elevated max-w-lg w-full rounded-2xl p-8 space-y-5 text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl glass-surface flex items-center justify-center text-blue-700 dark:text-blue-400">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">HTTP 404 · Route Unavailable</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Page not found
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            The TambeOS page you requested does not exist or has moved. Choose a verified destination below.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                onNavigate('landing');
              }
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 os-interactive-btn"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Platform</span>
          </a>
          <a
            href="/industries"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                onNavigate('industries');
              }
            }}
            className="px-4 py-2.5 rounded-xl glass-surface text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 os-interactive-btn"
          >
            Browse Industries
          </a>
          <a
            href="/pricing"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                onNavigate('pricing');
              }
            }}
            className="px-4 py-2.5 rounded-xl glass-surface text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 os-interactive-btn"
          >
            View Pricing
          </a>
        </div>
      </div>
    </main>
  );
}
